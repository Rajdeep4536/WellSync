/**
 * Side-effect layer for "Fun nudges": playful hydration / walk / morning
 * stretch notifications, at most 2 a day, 09:00–20:00, kept 3 h away from
 * every other notification the app schedules (water reminders, which repeat
 * all day, get a smaller gap: about half their interval).
 *
 * The scheduling decisions live in the pure `nudgePlanner.ts`. This file only
 * reads what is already scheduled, persists the plan, and mirrors it into
 * notifee triggers. It never asks for notification permission itself: if the
 * user has not granted it through the app's existing flows, nothing is
 * scheduled.
 *
 * Must not import waterReminderService / reminderService /
 * notificationSettingsService (they call
 * `requestNudgeResync`, so importing them back would be circular).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {
  AlarmType,
  AndroidImportance,
  AndroidVisibility,
  AuthorizationStatus,
  RepeatFrequency,
  TriggerType,
  type TimestampTrigger,
} from '@notifee/react-native';
import { Platform } from 'react-native';

import {
  planNudges,
  toDayKey,
  type BusyTrigger,
  type NudgeCategory,
  type PlannedNudge,
  type RecentMessageIds,
} from './nudgePlanner';

export const NUDGE_CHANNEL_ID = 'wellsync_nudges';
export const NUDGE_ID_PREFIX = 'nudge-';
export const NUDGES_ENABLED_KEY = '@wellsync/nudgesEnabled';
const NUDGE_STATE_KEY = 'vt:nudges:state:v1';
const WATER_REMINDER_ID_PREFIX = 'water-reminder-';
const RESYNC_DEBOUNCE_MS = 2000;
/** Nudges due within this window are treated as already delivered. */
const DELIVERED_SLACK_MS = 60_000;

type NudgeState = {
  uid: string;
  plan: PlannedNudge[];
  recentMessageIds: RecentMessageIds;
};

export type NudgeSyncInput = { uid: string; stepGoalMetToday: boolean };

const EMPTY_RECENT: RecentMessageIds = { hydration: [], walk: [], wake: [] };

// --- Enabled flag (device-local) -------------------------------------------

export const getNudgesEnabled = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(NUDGES_ENABLED_KEY)) !== 'false';
  } catch {
    return true;
  }
};

/** Persists the toggle, then cancels or re-plans right away. */
export const setNudgesEnabled = async (enabled: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(NUDGES_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Non-fatal: the in-memory sync below still applies the choice.
  }
  if (!enabled) {
    await cancelFunNudges();
    return;
  }
  if (lastInput) {
    await syncFunNudges(lastInput);
  }
};

// --- Permission (read-only, never prompts) ---------------------------------

export const canSendNudges = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  try {
    const settings = await notifee.getNotificationSettings();
    if (settings.authorizationStatus !== AuthorizationStatus.AUTHORIZED)
      return false;
    return !(await notifee.isChannelBlocked(NUDGE_CHANNEL_ID));
  } catch {
    return false;
  }
};

const ensureChannel = async (): Promise<void> => {
  await notifee.createChannel({
    id: NUDGE_CHANNEL_ID,
    name: 'Fun nudges',
    description:
      'Playful reminders to sip water, stretch and take a short walk.',
    // DEFAULT: makes a sound but never pops up over what the user is doing.
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
    visibility: AndroidVisibility.PUBLIC,
  });
};

// --- State -----------------------------------------------------------------

const loadState = async (): Promise<NudgeState | null> => {
  try {
    const raw = await AsyncStorage.getItem(NUDGE_STATE_KEY);
    return raw ? (JSON.parse(raw) as NudgeState) : null;
  } catch {
    return null;
  }
};

const saveState = async (state: NudgeState): Promise<void> => {
  try {
    await AsyncStorage.setItem(NUDGE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Losing the state only means the next sync re-plans from scratch.
  }
};

const scheduledNudgeIds = async (): Promise<string[]> => {
  try {
    const ids = await notifee.getTriggerNotificationIds();
    return ids.filter(id => id.startsWith(NUDGE_ID_PREFIX));
  } catch {
    return [];
  }
};

// --- Serialized sync -------------------------------------------------------

let chain: Promise<void> = Promise.resolve();
let lastInput: NudgeSyncInput | null = null;
let resyncTimer: ReturnType<typeof setTimeout> | null = null;

const enqueue = (task: () => Promise<void>): Promise<void> => {
  const run = chain.then(task, task);
  chain = run.catch(error => {
    console.warn('[Nudges] sync failed:', error);
  });
  return chain;
};

/**
 * Cancels the scheduled triggers but keeps the history of nudges that were
 * already delivered (and the recently used message ids). Without it, toggling
 * off/on, a failed permission read or logout + login on the same day would let
 * the next sync exceed the daily cap and the 3 h gap.
 */
const cancelNow = async (): Promise<void> => {
  const ids = await scheduledNudgeIds();
  if (ids.length > 0) {
    await notifee.cancelTriggerNotifications(ids).catch(() => {});
  }
  const saved = await loadState();
  if (!saved) return;
  const cutoff = Date.now() + DELIVERED_SLACK_MS;
  await saveState({
    uid: saved.uid,
    plan: (saved.plan ?? []).filter(p => p.timestamp <= cutoff),
    recentMessageIds: saved.recentMessageIds ?? EMPTY_RECENT,
  });
};

/** Minutes between consecutive daily water reminders (smallest spacing). */

const syncNow = async (input: NudgeSyncInput): Promise<void> => {
  if (!input.uid || !(await getNudgesEnabled()) || !(await canSendNudges())) {
    await cancelNow();
    return;
  }
  await ensureChannel();

  // What is actually scheduled right now covers water reminders, the daily
  // reminder and the 9 pm summary without any Firestore read.
  const triggers = await notifee.getTriggerNotifications();
  const busy: BusyTrigger[] = [];
  const water: BusyTrigger[] = [];
  let waterOn = false;
  for (const { notification, trigger } of triggers) {
    const id = notification.id ?? '';
    if (id.startsWith(NUDGE_ID_PREFIX)) continue;
    const isWater = id.startsWith(WATER_REMINDER_ID_PREFIX);
    if (isWater) waterOn = true;
    if (trigger.type !== TriggerType.TIMESTAMP) continue;
    const entry: BusyTrigger = {
      timestamp: trigger.timestamp,
      repeatDaily: trigger.repeatFrequency === RepeatFrequency.DAILY,
    };
    (isWater ? water : busy).push(entry);
  }
  // Water reminders keep the same full gap as every other notification:
  // frequent water reminders mean fewer nudges, never back-to-back pings.
  for (const w of water) busy.push(w);
  const skipCategories: NudgeCategory[] = waterOn ? ['hydration'] : [];

  const now = Date.now();
  const saved = await loadState();
  let state: NudgeState;
  if (saved && saved.uid === input.uid) {
    state = saved;
  } else {
    // A different account on the same phone: the person holding it already
    // got today's delivered nudges, so they still count toward cap and gap.
    const todayKey = toDayKey(now);
    state = {
      uid: input.uid,
      plan: (saved?.plan ?? []).filter(
        p => p.dayKey === todayKey && p.timestamp <= now + DELIVERED_SLACK_MS,
      ),
      recentMessageIds: saved?.recentMessageIds ?? EMPTY_RECENT,
    };
  }

  const { plan, recentMessageIds } = planNudges({
    now,
    rng: Math.random,
    busy,
    skipCategories,
    stepGoalMetToday: input.stepGoalMetToday,
    previousPlan: state.plan ?? [],
    recentMessageIds: state.recentMessageIds ?? EMPTY_RECENT,
  });

  const future = plan.filter(p => p.timestamp > now);
  const previousById = new Map((state.plan ?? []).map(p => [p.id, p]));
  const scheduled = new Set(await scheduledNudgeIds());

  // Cancel anything scheduled that is not in the new plan unchanged
  // (also clears orphans if stored state was lost).
  const unchanged = (p: PlannedNudge): boolean => {
    const prev = previousById.get(p.id);
    return (
      !!prev &&
      scheduled.has(p.id) &&
      prev.timestamp === p.timestamp &&
      prev.messageId === p.messageId
    );
  };
  const keepIds = new Set(future.filter(unchanged).map(p => p.id));
  const toCancel = [...scheduled].filter(id => !keepIds.has(id));
  if (toCancel.length > 0) {
    await notifee.cancelTriggerNotifications(toCancel).catch(() => {});
  }

  for (const p of future) {
    if (keepIds.has(p.id)) continue;
    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: p.timestamp,
      // Inexact AlarmManager alarm (setAndAllowWhileIdle): bounded delay even
      // in Doze, unlike WorkManager, and no SCHEDULE_EXACT_ALARM permission
      // (notifee only checks that permission for the SET_EXACT* / ALARM_CLOCK
      // types).
      alarmManager: { type: AlarmType.SET_AND_ALLOW_WHILE_IDLE },
    };
    try {
      await notifee.createTriggerNotification(
        {
          id: p.id,
          title: p.title,
          body: p.body,
          data: { kind: 'fun-nudge', category: p.category },
          android: {
            channelId: NUDGE_CHANNEL_ID,
            pressAction: { id: 'default' },
            smallIcon: 'ic_notif_steps',
            largeIcon: 'ic_app_logo',
            color: '#3A59F0',
            importance: AndroidImportance.DEFAULT,
            visibility: AndroidVisibility.PUBLIC,
            autoCancel: true,
          },
        },
        trigger,
      );
    } catch (error) {
      console.warn('[Nudges] failed to schedule', p.id, error);
    }
  }

  await saveState({ uid: input.uid, plan, recentMessageIds });
};

// --- Public API --------------------------------------------------------------

/** Re-plans the rolling 3-day horizon. Safe to call often; runs one at a time. */
export const syncFunNudges = (input: NudgeSyncInput): Promise<void> => {
  lastInput = input;
  return enqueue(() => syncNow(input));
};

/**
 * Cancels every scheduled nudge (logout / toggle off). Already-delivered
 * nudges stay in the saved history so the daily cap and gap still hold.
 */
export const cancelFunNudges = (): Promise<void> => {
  if (resyncTimer) {
    clearTimeout(resyncTimer);
    resyncTimer = null;
  }
  return enqueue(cancelNow);
};

/** Forget the signed-in user (logout) so no debounced resync revives nudges. */
export const resetFunNudges = (): Promise<void> => {
  lastInput = null;
  return cancelFunNudges();
};

/**
 * Debounced re-plan with the last inputs. Called by the other notification
 * services after they change their schedule, so nudges keep their 3 h gap.
 */
export const requestNudgeResync = (): void => {
  if (!lastInput) return;
  if (resyncTimer) clearTimeout(resyncTimer);
  resyncTimer = setTimeout(() => {
    resyncTimer = null;
    if (lastInput) {
      syncFunNudges(lastInput).catch(() => {});
    }
  }, RESYNC_DEBOUNCE_MS);
};
