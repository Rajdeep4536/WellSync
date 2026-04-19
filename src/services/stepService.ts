/**
 * Thin bridge over the native foreground service that owns the persistent
 * step notification. This file deliberately has NO step-reading logic — the
 * only source of truth for step counts is `healthService.ts` (Health Connect).
 *
 * What this file does:
 *   - Exposes permission helpers for POST_NOTIFICATIONS.
 *   - Pushes a step count to the native service so the notification updates.
 *   - Pushes a goal to the native service so the progress bar reflects it.
 *   - Starts / stops the foreground service and the periodic background sync.
 */

import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

type StepNativeModule = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  isEnabled: () => Promise<boolean>;
  setGoal: (goal: number) => Promise<void>;
  setSteps: (steps: number) => Promise<void>;
  schedulePeriodicSync?: (intervalMinutes: number) => Promise<void>;
  cancelPeriodicSync?: () => Promise<void>;
};

const stepNative = NativeModules.StepService as StepNativeModule | undefined;

const normalize = (value: number): number => {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
};

export const hasNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return Platform.OS === 'android';
  }
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (Platform.Version < 33) {
    return true;
  }
  if (await hasNotificationPermission()) {
    return true;
  }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

export const isBackgroundStepTrackingEnabled = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return false;
  }
  try {
    return await stepNative.isEnabled();
  } catch {
    return true;
  }
};

export const startBackgroundStepTracking = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return false;
  }
  // POST_NOTIFICATIONS: needed for the ongoing step notification.
  // ACTIVITY_RECOGNITION: Android 14+ gates foregroundServiceType="health"
  // on holding this permission, even if the app never reads the sensor.
  // Without it, StepTrackingService.onCreate() throws SecurityException.
  if (!(await requestNotificationPermission())) {
    return false;
  }
  if (Platform.Version >= 29) {
    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
    );
    if (!granted) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      );
      if (result !== PermissionsAndroid.RESULTS.GRANTED) {
        // User denied — don't crash by trying to start the foreground service.
        return false;
      }
    }
  }
  try {
    await stepNative.start();
    return true;
  } catch {
    return false;
  }
};

export const stopBackgroundStepTracking = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return false;
  }
  await stepNative.stop();
  return true;
};

export const setNativeStepGoal = async (goal: number): Promise<void> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return;
  }
  try {
    await stepNative.setGoal(normalize(goal));
  } catch {
    // Non-critical: notification will keep its last cached goal.
  }
};

/**
 * Push the authoritative Health Connect step count to the native service so
 * the foreground notification displays the SAME number the dashboard shows.
 */
export const setNativeStepCount = async (steps: number): Promise<void> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return;
  }
  try {
    await stepNative.setSteps(normalize(steps));
  } catch {
    // Non-critical: notification keeps its last known value.
  }
};

/**
 * Ask Android to schedule a periodic background sync that reads from Health
 * Connect → Firestore every `intervalMinutes`. The native layer uses
 * WorkManager + HeadlessJsTaskService to run the JS sync task.
 *
 * WorkManager enforces a minimum interval of 15 minutes, so values below that
 * are clamped by the native side.
 */
export const schedulePeriodicSync = async (intervalMinutes = 15): Promise<void> => {
  if (Platform.OS !== 'android' || !stepNative?.schedulePeriodicSync) {
    return;
  }
  try {
    await stepNative.schedulePeriodicSync(intervalMinutes);
  } catch {
    // Non-critical.
  }
};

export const cancelPeriodicSync = async (): Promise<void> => {
  if (Platform.OS !== 'android' || !stepNative?.cancelPeriodicSync) {
    return;
  }
  try {
    await stepNative.cancelPeriodicSync();
  } catch {
    // Non-critical.
  }
};
