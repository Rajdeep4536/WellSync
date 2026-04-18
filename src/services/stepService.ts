import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

import { getTodayKey } from '../utils/date';
import {
  ensureHealthConnectReady,
  getTodayStepsFromHealthConnect,
  hasHealthConnectPermission,
  requestHealthConnectPermissions,
} from './healthConnectService';
import { storageService } from './storageService';

const STEP_CACHE_KEY = storageService.keys.STEP_CACHE;

type StepHistoryCache = Record<string, number>;
type StepNativeModule = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  getSteps: () => Promise<number>;
  isEnabled: () => Promise<boolean>;
  setGoal: (goal: number) => Promise<void>;
  setSteps: (steps: number) => Promise<void>;
};

export type StepSourceName = 'health_connect' | 'sensor' | 'cache';

const stepNative = NativeModules.StepService as StepNativeModule | undefined;
const stepEmitter = stepNative ? new NativeEventEmitter(NativeModules.StepService) : null;

export const normalizeSteps = (value: number | null | undefined): number => {
  if (value == null || !Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
};

const readCache = async (): Promise<StepHistoryCache> => {
  try {
    return await storageService.get<StepHistoryCache>(STEP_CACHE_KEY, {});
  } catch {
    return {};
  }
};

const writeCache = async (next: StepHistoryCache): Promise<void> => {
  await storageService.set(STEP_CACHE_KEY, next);
};

export const hasNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (Platform.Version < 33) {
    return true;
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

export const requestPermissions = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return false;
  }

  if (!(await requestNotificationPermission())) {
    return false;
  }

  if (Platform.Version < 29) {
    return true;
  }

  const alreadyGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
  );
  if (alreadyGranted) {
    return true;
  }
  const status = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
  );
  return status === PermissionsAndroid.RESULTS.GRANTED;
};

export const loadCachedSteps = async (
  dateKey = getTodayKey(),
): Promise<number> => {
  const cache = await readCache();
  return normalizeSteps(cache[dateKey] ?? 0);
};

export const saveCachedSteps = async (
  steps: number,
  dateKey = getTodayKey(),
): Promise<void> => {
  const cache = await readCache();
  const prev = normalizeSteps(cache[dateKey] ?? 0);
  const next = normalizeSteps(steps);
  // Monotonic within a day — avoid stomping a higher value with a stale lower one.
  if (next === prev) {
    return;
  }
  cache[dateKey] = Math.max(prev, next);
  await writeCache(cache);
};

const getSensorSteps = async (): Promise<number | null> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return null;
  }
  try {
    return normalizeSteps(await stepNative.getSteps());
  } catch {
    return null;
  }
};

/**
 * Single-source read. Precedence:
 *   1. Health Connect (authoritative; same value shown by Google Fit / Samsung Health)
 *   2. Native sensor (live fallback — may reset on reboot, so never persisted alone)
 *   3. Local cache (last known value for continuity)
 *
 * Returns both the resolved step count and the source it came from so callers
 * can decide whether to persist (Health Connect → yes, sensor → UI only).
 */
export const readTodaySteps = async (): Promise<{
  steps: number;
  source: StepSourceName;
}> => {
  if (Platform.OS !== 'android') {
    return { steps: 0, source: 'cache' };
  }

  if (await ensureHealthConnectReady()) {
    const hc = await getTodayStepsFromHealthConnect();
    if (hc != null && hc >= 0) {
      return { steps: normalizeSteps(hc), source: 'health_connect' };
    }
  }

  const sensor = await getSensorSteps();
  if (sensor != null && sensor > 0) {
    return { steps: sensor, source: 'sensor' };
  }

  const cached = await loadCachedSteps();
  return { steps: cached, source: 'cache' };
};

/** Back-compat thin wrapper for code paths that don't need the source. */
export const getTodaySteps = async (): Promise<number> => {
  const { steps } = await readTodaySteps();
  return steps;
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
  if (!(await requestPermissions())) {
    return false;
  }
  await stepNative.start();
  return true;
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
    await stepNative.setGoal(goal);
  } catch {
    // Non-critical: notification will still work with its last cached goal.
  }
};

/**
 * Push the authoritative step count (from Health Connect or merged cloud value)
 * into the native foreground service so the notification displays the SAME
 * number the dashboard shows.
 */
export const setNativeStepCount = async (steps: number): Promise<void> => {
  if (Platform.OS !== 'android' || !stepNative) {
    return;
  }
  try {
    await stepNative.setSteps(normalizeSteps(steps));
  } catch {
    // Non-critical: notification can continue using sensor values.
  }
};

export const requestHealthConnectAccess = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (!(await ensureHealthConnectReady())) {
    return false;
  }
  if (await hasHealthConnectPermission()) {
    return true;
  }
  return requestHealthConnectPermissions();
};

type StepUpdate = { steps: number; source: StepSourceName };

/**
 * Subscribe to live step updates. Emits whenever:
 *   - Native foreground service reports a new sensor tick (push)
 *   - App resumes and we fetch a fresh Health Connect snapshot (caller-driven)
 *
 * There is NO JS-side polling and NO duplicate listeners. The caller decides
 * when to trigger a refresh (typically on focus / interval in useHealthSync).
 */
export const subscribeToSteps = (
  callback: (update: StepUpdate) => void,
): (() => void) => {
  let canceled = false;
  let eventSubscription: { remove: () => void } | null = null;

  const emit = (steps: number, source: StepSourceName) => {
    if (canceled) {
      return;
    }
    const normalized = normalizeSteps(steps);
    saveCachedSteps(normalized, getTodayKey()).catch(() => {});
    callback({ steps: normalized, source });
  };

  if (stepEmitter) {
    eventSubscription = stepEmitter.addListener(
      'StepServiceUpdate',
      (event: { steps?: number }) => emit(event?.steps ?? 0, 'sensor'),
    );
  }

  // Kick off one async read so the caller has a value as soon as possible.
  // Health Connect takes precedence; sensor is a fallback for live UI.
  readTodaySteps()
    .then(({ steps, source }) => emit(steps, source))
    .catch(() => {});

  return () => {
    canceled = true;
    eventSubscription?.remove();
  };
};

/** Exposed for debug / manual refresh flows. */
export const refreshStepsNow = async (): Promise<StepUpdate> => {
  const { steps, source } = await readTodaySteps();
  await saveCachedSteps(steps, getTodayKey());
  return { steps, source };
};
