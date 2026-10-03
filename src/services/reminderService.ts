/**
 * Schedules the daily "check-in" reminder notification that the user
 * configures from Settings → Reminder.
 *
 * Uses Notifee's TimestampTrigger with RepeatFrequency.DAILY so a single
 * scheduled notification fires every day at the chosen time.
 */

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

const REMINDER_NOTIFICATION_ID = 'wellsync-daily-reminder';
const REMINDER_CHANNEL_ID = 'wellsync-reminder';

const ensureReminderChannel = async (): Promise<void> => {
  if (Platform.OS !== 'android') return;
  await notifee.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'Daily reminder',
    sound: 'default',
    importance: AndroidImportance.DEFAULT,
    visibility: AndroidVisibility.PUBLIC,
  });
};

/** Convert "HH:mm" to the next matching timestamp (today if future, else tomorrow). */
const nextTimestampFor = (time: string): number => {
  const [hourRaw, minuteRaw] = time.split(':');
  const hour = Math.max(0, Math.min(23, Number(hourRaw) || 0));
  const minute = Math.max(0, Math.min(59, Number(minuteRaw) || 0));
  const now = dayjs();
  const target = now.hour(hour).minute(minute).second(0).millisecond(0);
  return target.isAfter(now) ? target.valueOf() : target.add(1, 'day').valueOf();
};

export const scheduleDailyReminder = async (time: string): Promise<void> => {
  await ensureReminderChannel();
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: nextTimestampFor(time),
    repeatFrequency: RepeatFrequency.DAILY,
    alarmManager: Platform.OS === 'android',
  };
  await notifee.createTriggerNotification(
    {
      id: REMINDER_NOTIFICATION_ID,
      title: 'WellSync reminder',
      body: 'Time to check your steps, water, and health stats.',
      android: {
        channelId: REMINDER_CHANNEL_ID,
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
  requestNudgeResync();
};

export const cancelDailyReminder = async (): Promise<void> => {
  await notifee.cancelTriggerNotification(REMINDER_NOTIFICATION_ID).catch(() => {});
  requestNudgeResync();
};
