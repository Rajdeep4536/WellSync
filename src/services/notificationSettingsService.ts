import notifee, {
  AndroidImportance,
  AndroidVisibility,
  RepeatFrequency,
  TriggerType,
  type TimestampTrigger,
} from '@notifee/react-native';
import dayjs from 'dayjs';
import { Platform } from 'react-native';

import { requestNudgeResync } from './nudgeService';
import { storageService } from './storageService';
import { restoreReminderScheduleFromCloud, cancelAllReminders } from './waterReminderService';
import { startBackgroundStepTracking, stopBackgroundStepTracking } from './stepService';

export type NotificationSettings = {
  waterReminders: boolean;
  stepTracking: boolean;
  dailySummary: boolean;
};

const DAILY_SUMMARY_NOTIFICATION_ID = 'health-daily-summary';
const DAILY_SUMMARY_CHANNEL_ID = 'health-summary';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  waterReminders: true,
  stepTracking: true,
  dailySummary: false,
};

const normalizeSettings = (input?: Partial<NotificationSettings>): NotificationSettings => ({
  waterReminders:
    typeof input?.waterReminders === 'boolean'
      ? input.waterReminders
      : DEFAULT_NOTIFICATION_SETTINGS.waterReminders,
  stepTracking:
    typeof input?.stepTracking === 'boolean'
      ? input.stepTracking
      : DEFAULT_NOTIFICATION_SETTINGS.stepTracking,
  dailySummary:
    typeof input?.dailySummary === 'boolean'
      ? input.dailySummary
      : DEFAULT_NOTIFICATION_SETTINGS.dailySummary,
});

const nextDailySummaryTimestamp = (): number => {
  const now = dayjs();
  const today9pm = now.hour(21).minute(0).second(0).millisecond(0);
  return today9pm.isAfter(now) ? today9pm.valueOf() : today9pm.add(1, 'day').valueOf();
};

const ensureDailySummaryChannel = async (): Promise<void> => {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: DAILY_SUMMARY_CHANNEL_ID,
    name: 'Daily Health Summary',
    sound: 'default',
    importance: AndroidImportance.DEFAULT,
    visibility: AndroidVisibility.PUBLIC,
  });
};

const scheduleDailySummary = async (): Promise<void> => {
  await ensureDailySummaryChannel();
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextDailySummaryTimestamp(),
    repeatFrequency: RepeatFrequency.DAILY,
    alarmManager: Platform.OS === 'android',
  };
  await notifee.createTriggerNotification(
    {
      id: DAILY_SUMMARY_NOTIFICATION_ID,
      title: 'WellSync Daily Check-in',
      body: 'See your steps, water, and calories summary for today.',
      android: {
        channelId: DAILY_SUMMARY_CHANNEL_ID,
        pressAction: { id: 'default' },
        smallIcon: 'ic_notif_steps',
        largeIcon: 'ic_app_logo',
        color: '#3A59F0',
        importance: AndroidImportance.DEFAULT,
        visibility: AndroidVisibility.PUBLIC,
      },
    },
    trigger,
  );
  // Keep fun nudges 3 h away from the new 21:00 summary.
  requestNudgeResync();
};

const cancelDailySummary = async (): Promise<void> => {
  await notifee.cancelTriggerNotification(DAILY_SUMMARY_NOTIFICATION_ID).catch(() => {});
  requestNudgeResync();
};

export const getNotificationSettings = async (): Promise<NotificationSettings> => {
  const raw = await storageService.get<Partial<NotificationSettings>>(
    storageService.keys.NOTIFICATION_SETTINGS,
    DEFAULT_NOTIFICATION_SETTINGS,
  );
  return normalizeSettings(raw);
};

export const saveNotificationSettings = async (
  settings: Partial<NotificationSettings>,
): Promise<NotificationSettings> => {
  const merged = normalizeSettings({
    ...(await getNotificationSettings()),
    ...settings,
  });
  await storageService.set(storageService.keys.NOTIFICATION_SETTINGS, merged);
  return merged;
};

export const applyNotificationSettings = async (
  settings: NotificationSettings,
  userId?: string,
): Promise<void> => {
  if (settings.waterReminders) {
    if (userId) {
      await restoreReminderScheduleFromCloud(userId).catch(() => {});
    }
  } else {
    await cancelAllReminders().catch(() => {});
  }

  if (settings.stepTracking) {
    await startBackgroundStepTracking().catch(() => {});
  } else {
    await stopBackgroundStepTracking().catch(() => {});
  }

  if (settings.dailySummary) {
    await scheduleDailySummary().catch(() => {});
  } else {
    await cancelDailySummary().catch(() => {});
  }
};

export const updateNotificationSettings = async (
  patch: Partial<NotificationSettings>,
  userId?: string,
): Promise<NotificationSettings> => {
  const next = await saveNotificationSettings(patch);
  await applyNotificationSettings(next, userId);
  return next;
};

