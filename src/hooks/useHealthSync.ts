import { useEffect, useRef } from 'react';
import { Linking, Platform } from 'react-native';

import { useAuth } from '../context/AuthContext';
import {
  getDailyData,
  getDailyLogsRange,
  getStepsEntry,
  getStepsRange,
  getUserGoals,
  listenStepsEntry,
  listenToDailyData,
  saveDailyData,
  saveGoals,
} from '../services/firestoreService';
import {
  openHealthConnectSettings,
  type PermissionRequestOutcome,
  requestPermissions as requestHealthPermissions,
  syncSteps,
} from '../services/healthService';
import { loadPreferences } from '../services/preferencesService';
import {
  cancelDailyReminder,
  scheduleDailyReminder,
} from '../services/reminderService';
import {
  schedulePeriodicSync,
  setNativeStepCount,
  setNativeStepGoal,
  startBackgroundStepTracking,
} from '../services/stepService';
import type { DailyLog } from '../store/types';
import { useHealthStore } from '../store/useHealthStore';
import { getTodayKey } from '../utils/date';
import { appAlert } from '../utils/feedback';

type WaterPayload = {
  date: string;
  water: number;
  waterGoal: number;
  waterEntries: Array<{ id: string; amount: number; timestamp: string }>;
};

const BG_SYNC_INTERVAL_MINUTES = 15;
const FIRESTORE_WATER_SAVE_DEBOUNCE_MS = 1500;

// Play Store link for the standalone Health Connect app (needed on Android
// <14; on Android 14+ it's built into the system).
const HC_PLAY_STORE_URL =
  'market://details?id=com.google.android.apps.healthdata';
const HC_PLAY_STORE_WEB_URL =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';

const openPlayStoreForHealthConnect = () => {
  Linking.openURL(HC_PLAY_STORE_URL).catch(() => {
    Linking.openURL(HC_PLAY_STORE_WEB_URL).catch(() => {});
  });
};

/**
 * Surface a user-facing alert describing exactly what went wrong with the
 * Health Connect permission flow and what the user can do about it. This is
 * the "if not give allowance then app may not work properly" message.
 */
const showPermissionOutcomeAlert = (outcome: PermissionRequestOutcome) => {
  if (outcome.ok) {
    return;
  }
  switch (outcome.reason) {
    case 'notifications_denied':
      appAlert(
        'Notifications disabled',
        'WellSync uses notifications to show your step count in real time. ' +
          'You can enable them later from system settings, but the step ' +
          'notification will not appear until you do.',
        undefined,
        { variant: 'warning' },
      );
      return;
    case 'hc_not_installed':
      appAlert(
        'Install Health Connect',
        'WellSync needs the Health Connect app to read your step data. ' +
          'Without it, the dashboard will not be able to track your steps.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Install', onPress: openPlayStoreForHealthConnect },
        ],
        { variant: 'info' },
      );
      return;
    case 'hc_needs_update':
      appAlert(
        'Update Health Connect',
        'Your Health Connect app is outdated. Please update it from the Play ' +
          'Store so WellSync can sync your step data.',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Update', onPress: openPlayStoreForHealthConnect },
        ],
        { variant: 'info' },
      );
      return;
    case 'hc_unsupported':
      appAlert(
        'Health Connect not supported',
        'This device does not support Health Connect. WellSync cannot sync ' +
          'step data here — dashboard values may be inaccurate.',
        undefined,
        { variant: 'warning' },
      );
      return;
    case 'steps_permission_denied':
      appAlert(
        'Steps permission required',
        'WellSync cannot read your step count without your permission. ' +
          'The dashboard will show stale or zero data until you grant access. ' +
          'You can grant it from Health Connect settings.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open settings', onPress: () => openHealthConnectSettings() },
        ],
        { variant: 'warning' },
      );
      return;
    case 'error':
    default:
      appAlert(
        'Permission error',
        'Something went wrong while asking for step permissions. Please try ' +
          'again later — the app may show inaccurate data until then.',
        undefined,
        { variant: 'error' },
      );
  }
};

const toISODateKey = (value: Date): string => value.toISOString().slice(0, 10);

const getDateRangeWindow = (days: number): { startDate: string; endDate: string } => {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  return {
    startDate: toISODateKey(start),
    endDate: toISODateKey(end),
  };
};

/**
 * Central sync coordinator. Runs once per authenticated session and:
 *
 *   1. Loads the user's profile + daily logs from Firestore (instant UI).
 *   2. Subscribes to today's `steps/{date}` doc for real-time multi-device sync.
 *   3. Asks Health Connect for permission and schedules the background
 *      WorkManager job so step counts stay fresh even when the app is closed.
 *   4. Debounces writes of water / goals back to Firestore.
 *
 * Step writes are handled inside the HC sync flow (`syncSteps`) — this hook
 * never writes steps directly.
 */
export const useHealthSync = (): void => {
  const { user, isAuthenticated } = useAuth();
  const activeUser = isAuthenticated ? user : null;
  const hydrateDailyData = useHealthStore(state => state.hydrateDailyData);
  const setSteps = useHealthStore(state => state.setSteps);
  const setGoals = useHealthStore(state => state.setGoals);
  const setPreferences = useHealthStore(state => state.setPreferences);
  const addWater = useHealthStore(state => state.addWater);
  const markCloudSync = useHealthStore(state => state.markCloudSync);

  const firestoreDisabledRef = useRef(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPushedStepsRef = useRef<number>(-1);
  const isApplyingRemoteStepsRef = useRef(false);

  useEffect(() => {
    if (!activeUser) {
      return;
    }

    const uid = activeUser.uid;
    const todayKey = getTodayKey();
    let isMounted = true;
    let unsubscribeSteps: (() => void) | null = null;
    let unsubscribeDaily: (() => void) | null = null;

    const pushStepsToNativeIfNewer = (value: number) => {
      const next = Math.max(0, Math.floor(value));
      if (next === lastPushedStepsRef.current) {
        return;
      }
      lastPushedStepsRef.current = next;
      setNativeStepCount(next).catch(() => {});
    };

    const bootstrap = async () => {
      // STEP 1 — Ask for permissions FIRST, before any long-running Firestore
      // work, so the Health Connect prompt is guaranteed to surface while the
      // activity is still fresh and visible. Surface a targeted alert for
      // each failure mode so the user always knows why data may look wrong.
      if (Platform.OS === 'android') {
        const outcome = await requestHealthPermissions().catch(
          (error): PermissionRequestOutcome => ({ ok: false, reason: 'error', error }),
        );
        if (!isMounted) {
          return;
        }
        if (!outcome.ok) {
          showPermissionOutcomeAlert(outcome);
        }
      }

      // STEP 2 — Firestore-first hydrate so the dashboard has SOMETHING to
      // show instantly (even if the HC read is slow or the user just denied).
      let remoteGoals: Partial<{ stepGoal: number; waterGoal: number }> | null = null;
      try {
        const [remoteDaily, goals, remoteStepsToday, remotePrefs] = await Promise.all([
          getDailyData(uid, todayKey),
          getUserGoals(uid),
          getStepsEntry(uid, todayKey),
          loadPreferences(uid),
        ]);
        remoteGoals = goals;

        if (isMounted && goals) {
          setGoals(goals, todayKey);
        }

        if (isMounted && remotePrefs) {
          setPreferences(remotePrefs);
          // Apply the reminder side-effect to match the persisted preference.
          if (remotePrefs.reminderEnabled) {
            scheduleDailyReminder(remotePrefs.reminderTime).catch(() => {});
          } else {
            cancelDailyReminder().catch(() => {});
          }
        }
        if (isMounted && remoteDaily) {
          hydrateDailyData(remoteDaily, { dateKey: todayKey, mergeStrategy: 'max' });
        }
        if (isMounted && remoteStepsToday != null) {
          isApplyingRemoteStepsRef.current = true;
          setSteps(remoteStepsToday, todayKey);
          isApplyingRemoteStepsRef.current = false;
          pushStepsToNativeIfNewer(remoteStepsToday);
        }
      } catch {
        firestoreDisabledRef.current = true;
      }

      if (!isMounted) {
        return;
      }

      // History for the weekly / monthly charts — steps table + dailyLogs.
      if (!firestoreDisabledRef.current) {
        const { startDate, endDate } = getDateRangeWindow(30);
        const [stepsHistory, dailyLogs] = await Promise.all([
          getStepsRange(uid, startDate, endDate),
          getDailyLogsRange(uid, startDate, endDate),
        ]);
        if (isMounted) {
          Object.entries(stepsHistory).forEach(([date, stepsForDay]) => {
            hydrateDailyData(
              { date, steps: stepsForDay },
              { dateKey: date, mergeStrategy: 'max' },
            );
          });
          Object.entries(dailyLogs).forEach(([date, dailyLog]: [string, DailyLog]) => {
            hydrateDailyData(dailyLog, { dateKey: date, mergeStrategy: 'max' });
          });
          markCloudSync();
        }
      }

      // STEP 3 — Real-time listener on today's canonical steps doc.
      if (!firestoreDisabledRef.current) {
        unsubscribeSteps = listenStepsEntry(
          uid,
          stepsForDay => {
            if (!isMounted || stepsForDay == null) {
              return;
            }
            isApplyingRemoteStepsRef.current = true;
            setSteps(stepsForDay, todayKey);
            isApplyingRemoteStepsRef.current = false;
            pushStepsToNativeIfNewer(stepsForDay);
            markCloudSync();
          },
          todayKey,
        );

        unsubscribeDaily = listenToDailyData(
          uid,
          dailyLog => {
            if (!isMounted || !dailyLog) {
              return;
            }
            hydrateDailyData(dailyLog, { dateKey: todayKey, mergeStrategy: 'max' });
          },
          todayKey,
        );
      }

      // STEP 4 — Start the foreground notification service + background
      // WorkManager. These also require POST_NOTIFICATIONS / ACTIVITY_RECOGNITION
      // which we already asked for above.
      await startBackgroundStepTracking().catch(() => false);
      await setNativeStepGoal(
        remoteGoals?.stepGoal ?? useHealthStore.getState().stepGoal,
      ).catch(() => {});
      await schedulePeriodicSync(BG_SYNC_INTERVAL_MINUTES).catch(() => {});

      // STEP 5 — Immediate HC sync so the dashboard is current before the
      // first WorkManager tick (which won't run for at least 15 min).
      syncSteps(uid).catch(() => {});
    };

    bootstrap().catch(() => {
      firestoreDisabledRef.current = true;
    });

    // Debounced write-back for non-step fields (water + goals). Step writes
    // are owned by the HC sync path and never travel this route, preventing
    // the feedback loop that used to drive the "steps jumping" bug.
    const unsubscribeStore = useHealthStore.subscribe((state, previousState) => {
      if (state.stepGoal !== previousState.stepGoal) {
        setNativeStepGoal(state.stepGoal).catch(() => {});
      }

      if (firestoreDisabledRef.current || isApplyingRemoteStepsRef.current) {
        return;
      }

      const waterChanged =
        state.water !== previousState.water ||
        state.waterGoal !== previousState.waterGoal ||
        state.stepGoal !== previousState.stepGoal ||
        state.waterEntriesByDate[todayKey] !== previousState.waterEntriesByDate[todayKey];

      if (!waterChanged) {
        return;
      }

      const payload: WaterPayload = {
        date: todayKey,
        water: state.water,
        waterGoal: state.waterGoal,
        waterEntries: state.waterEntriesByDate[todayKey] ?? [],
      };

      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }

      saveTimeout.current = setTimeout(async () => {
        try {
          await Promise.all([
            saveDailyData(
              uid,
              {
                water: payload.water,
                waterGoal: payload.waterGoal,
                waterEntries: payload.waterEntries,
                stepGoal: state.stepGoal,
              },
              todayKey,
            ),
            saveGoals(uid, {
              stepGoal: state.stepGoal,
              waterGoal: state.waterGoal,
            }),
          ]);
          markCloudSync();
        } catch {
          firestoreDisabledRef.current = true;
        }
      }, FIRESTORE_WATER_SAVE_DEBOUNCE_MS);
    });

    return () => {
      isMounted = false;
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
      unsubscribeSteps?.();
      unsubscribeDaily?.();
      unsubscribeStore();
    };
  }, [
    activeUser,
    addWater,
    hydrateDailyData,
    markCloudSync,
    setGoals,
    setPreferences,
    setSteps,
  ]);
};
