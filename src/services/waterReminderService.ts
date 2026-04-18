import dayjs from 'dayjs';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  RepeatFrequency,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import { Platform } from 'react-native';

import {
  getWaterReminderSettings,
  type WaterReminderSettings,
} from './firestoreService';
import { requestNotificationPermission } from './stepService';
import { storageService } from './storageService';

export const WATER_REMINDER_CHANNEL_ID = 'water-reminder';
export const WATER_REMINDER_TITLE = 'WellSync Reminder';

const REMINDER_MESSAGES = [
  '💧 Time to hydrate! Drink some water.',
  '🚰 Stay fresh! Take a sip of water.',
  '💦 Your body needs hydration. Drink now!',
  '🥤 Don’t forget your water break!',
  '🌿 Keep your energy up — hydrate!',
];

export const WATER_INTERVAL_OPTIONS = [15, 30, 45, 60, 120] as const;
export type WaterReminderInterval = (typeof WATER_INTERVAL_OPTIONS)[number];

export const DEFAULT_WATER_REMINDER_SETTINGS: WaterReminderSettings = {
  enabled: false,
  interval: 30,
  startTime: '08:00',
  endTime: '22:00',
};

const toMinuteOfDay = (time: string): number => {
  const [hourRaw, minuteRaw] = time.split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return 0;
  }
  const h = Math.max(0, Math.min(23, Math.round(hour)));
  const m = Math.max(0, Math.min(59, Math.round(minute)));
  return h * 60 + m;
};

const toTimeLabel = (minuteOfDay: number): string => {
  const normalized = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

export const normalizeWaterReminderSettings = (
  input?: Partial<WaterReminderSettings>,
): WaterReminderSettings => {
  const intervalCandidate = Math.round(input?.interval ?? DEFAULT_WATER_REMINDER_SETTINGS.interval);
  const interval = WATER_INTERVAL_OPTIONS.includes(intervalCandidate as WaterReminderInterval)
    ? intervalCandidate
    : DEFAULT_WATER_REMINDER_SETTINGS.interval;

  const startTime = input?.startTime ?? DEFAULT_WATER_REMINDER_SETTINGS.startTime;
  const endTime = input?.endTime ?? DEFAULT_WATER_REMINDER_SETTINGS.endTime;
  return {
    enabled: !!input?.enabled,
    interval,
    startTime: toTimeLabel(toMinuteOfDay(startTime)),
    endTime: toTimeLabel(toMinuteOfDay(endTime)),
    updatedAt: input?.updatedAt,
  };
};

export const generateTimeSlots = (
  intervalMinutes: number,
  startTime: string,
  endTime: string,
): string[] => {
  const interval = Math.max(1, Math.round(intervalMinutes));
  const start = toMinuteOfDay(startTime);
  const end = toMinuteOfDay(endTime);

  const slots: number[] = [];
  if (start <= end) {
    for (let minute = start; minute <= end; minute += interval) {
      slots.push(minute);
    }
  } else {
    for (let minute = start; minute < 1440; minute += interval) {
      slots.push(minute);
    }
    for (let minute = 0; minute <= end; minute += interval) {
      slots.push(minute);
    }
  }

  const unique = Array.from(new Set(slots.map(m => ((m % 1440) + 1440) % 1440))).sort(
    (a, b) => a - b,
  );
  return unique.map(toTimeLabel);
};

const toNextTimestamp = (timeLabel: string): number => {
  const [hourRaw, minuteRaw] = timeLabel.split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  const now = dayjs();
  const scheduledToday = now.hour(hour).minute(minute).second(0).millisecond(0);
  if (scheduledToday.isAfter(now)) {
    return scheduledToday.valueOf();
  }
  return scheduledToday.add(1, 'day').valueOf();
};

export const getRandomMessage = (): string =>
  REMINDER_MESSAGES[Math.floor(Math.random() * REMINDER_MESSAGES.length)]!;

const ensureReminderChannel = async (): Promise<void> => {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: WATER_REMINDER_CHANNEL_ID,
    name: 'Water Reminder',
    sound: 'default',
    importance: AndroidImportance.HIGH,
    vibration: true,
  });
};

const readScheduledIds = async (): Promise<string[]> =>
  storageService.get<string[]>(storageService.keys.WATER_REMINDER_SCHEDULED_IDS, []);

const writeScheduledIds = async (ids: string[]): Promise<void> =>
  storageService.set(storageService.keys.WATER_REMINDER_SCHEDULED_IDS, ids);

export const cancelAllReminders = async (): Promise<void> => {
  const existing = await readScheduledIds();
  if (existing.length > 0) {
    await Promise.all(existing.map(id => notifee.cancelTriggerNotification(id).catch(() => {})));
  }
  await writeScheduledIds([]);
};

const requestReminderPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    return requestNotificationPermission();
  }
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= 1;
};

export const scheduleReminders = async (
  rawSettings: Partial<WaterReminderSettings>,
): Promise<{ scheduledCount: number; ids: string[] }> => {
  const settings = normalizeWaterReminderSettings(rawSettings);
  await cancelAllReminders();

  if (!settings.enabled) {
    return { scheduledCount: 0, ids: [] };
  }

  const hasPermission = await requestReminderPermission();
  if (!hasPermission) {
    return { scheduledCount: 0, ids: [] };
  }

  await ensureReminderChannel();
  const slots = generateTimeSlots(settings.interval, settings.startTime, settings.endTime);
  const ids: string[] = [];

  for (const slot of slots) {
    const id = `water-reminder-${slot.replace(':', '')}`;
    const trigger: TimestampTrigger = {
      type: TriggerType.TIMESTAMP,
      timestamp: toNextTimestamp(slot),
      repeatFrequency: RepeatFrequency.DAILY,
      // Avoid exact-alarm restrictions on recent Android versions.
      alarmManager: false,
    };

    try {
      await notifee.createTriggerNotification(
        {
          id,
          title: WATER_REMINDER_TITLE,
          body: getRandomMessage(),
          android: {
            channelId: WATER_REMINDER_CHANNEL_ID,
            pressAction: { id: 'default' },
            smallIcon: 'ic_notif_steps',
            largeIcon: 'ic_app_logo',
            color: '#3A59F0',
            importance: AndroidImportance.HIGH,
            sound: 'default',
            visibility: AndroidVisibility.PUBLIC,
          },
        },
        trigger,
      );
      ids.push(id);
    } catch (error) {
      console.warn('[WaterReminder] Failed to schedule slot:', slot, error);
    }
  }

  await writeScheduledIds(ids);
  return { scheduledCount: ids.length, ids };
};

export const sendTestWaterReminderNotification = async (): Promise<void> => {
  const hasPermission = await requestReminderPermission();
  if (!hasPermission) {
    throw new Error('Notification permission is not granted.');
  }
  await ensureReminderChannel();
  await notifee.displayNotification({
    id: `water-reminder-test-${Date.now()}`,
    title: WATER_REMINDER_TITLE,
    body: 'Test reminder is working. You will keep getting hydration notifications as scheduled.',
    android: {
      channelId: WATER_REMINDER_CHANNEL_ID,
      pressAction: { id: 'default' },
      smallIcon: 'ic_notif_steps',
      largeIcon: 'ic_app_logo',
      color: '#3A59F0',
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
    },
  });
};

export const restoreReminderScheduleFromCloud = async (userId: string): Promise<void> => {
  if (!userId) {
    await cancelAllReminders();
    return;
  }
  const remote = await getWaterReminderSettings(userId);
  if (!remote) {
    await cancelAllReminders();
    return;
  }
  await scheduleReminders(remote);
};

// Backward/typo-safe aliases to avoid runtime crashes from stale imports.
export const restoreReminderScheduoleFromCloud = restoreReminderScheduleFromCloud;
export const restorereminderscheduolefromcloud = restoreReminderScheduleFromCloud;

const waterReminderService = {
  restoreReminderScheduleFromCloud,
  restoreReminderScheduoleFromCloud,
  restorereminderscheduolefromcloud,
  scheduleReminders,
  cancelAllReminders,
  sendTestWaterReminderNotification,
};

export default waterReminderService;
