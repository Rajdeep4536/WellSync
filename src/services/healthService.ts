/**
 * Unified health data service. Wraps Health Connect as the single source of
 * truth and provides a stable API for the rest of the app:
 *
 *   - requestPermissions() : ensure user has granted Steps read access
 *   - getTodaySteps()      : today's step count (midnight → now)
 *   - getStepsByDate(date) : a specific day's step count
 *   - getStepsRange(...)   : a date range (for history / weekly chart)
 *   - syncSteps(userId)    : read HC today + write to Firestore (used by
 *                            foreground hooks AND the background task)
 *
 * No other code in the app should talk to Health Connect directly. This keeps
 * the "single source of truth" rule enforceable.
 */

import { PermissionsAndroid, Platform } from 'react-native';
import dayjs from 'dayjs';

import { saveStepsEntry } from './firestoreService';
import { setNativeStepCount } from './stepService';

type Permission = { accessType: 'read' | 'write'; recordType: 'Steps' };

type TimeRangeFilter =
  | { operator: 'between'; startTime: string; endTime: string }
  | { operator: 'after'; startTime: string }
  | { operator: 'before'; endTime: string };

type HealthConnectModule = {
  initialize: () => Promise<boolean>;
  getSdkStatus?: () => Promise<number>;
  requestPermission: (permissions: Permission[]) => Promise<Permission[]>;
  getGrantedPermissions: () => Promise<Permission[]>;
  readRecords: (
    recordType: 'Steps',
    options: { timeRangeFilter: TimeRangeFilter; pageSize?: number },
  ) => Promise<{ records: Array<{ count: number; startTime: string; endTime: string }> }>;
  aggregateRecord?: (options: {
    recordType: 'Steps';
    timeRangeFilter: TimeRangeFilter;
  }) => Promise<{ COUNT_TOTAL?: number } | null>;
  openHealthConnectSettings?: () => Promise<void>;
};

// androidx.health.connect.client.HealthConnectClient SDK status constants.
export const HC_SDK_UNAVAILABLE = 1;
export const HC_SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED = 2;
export const HC_SDK_AVAILABLE = 3;

export type HealthConnectAvailability =
  | 'available'
  | 'unsupported'   // Android too old, or no HC support at all
  | 'not_installed' // HC app needs to be installed from Play Store (Android <14)
  | 'needs_update'; // HC installed but outdated

const REQUIRED_PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'Steps' },
];

let cachedModule: HealthConnectModule | null | undefined;
let initPromise: Promise<boolean> | null = null;

const loadModule = (): HealthConnectModule | null => {
  if (Platform.OS !== 'android') {
    return null;
  }
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-health-connect') as HealthConnectModule;
    cachedModule = mod ?? null;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
};

export const isHealthConnectAvailable = (): boolean => loadModule() !== null;

const initializeOnce = async (): Promise<boolean> => {
  const mod = loadModule();
  if (!mod) {
    return false;
  }
  if (!initPromise) {
    initPromise = mod.initialize().catch(() => false);
  }
  return initPromise;
};

/**
 * Tells us whether Health Connect can actually be used right now. This is the
 * check to run BEFORE attempting requestPermissions(), so we can give the
 * user a useful message instead of silently failing.
 */
export const getHealthConnectAvailability = async (): Promise<HealthConnectAvailability> => {
  const mod = loadModule();
  if (!mod) {
    return 'unsupported';
  }
  if (!(await initializeOnce())) {
    // Initialize failed — almost always "app not installed" on Android <14.
    return 'not_installed';
  }
  if (mod.getSdkStatus) {
    try {
      const status = await mod.getSdkStatus();
      if (status === HC_SDK_AVAILABLE) {
        return 'available';
      }
      if (status === HC_SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
        return 'needs_update';
      }
      return 'not_installed';
    } catch {
      return 'unsupported';
    }
  }
  return 'available';
};

export const openHealthConnectSettings = async (): Promise<void> => {
  const mod = loadModule();
  if (!mod?.openHealthConnectSettings) {
    return;
  }
  try {
    await mod.openHealthConnectSettings();
  } catch {
    // no-op
  }
};

const normalize = (value: number | null | undefined): number => {
  if (value == null || !Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
};

const ensureNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return true;
  }
  if (
    await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
  ) {
    return true;
  }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

/**
 * Android 14+ requires the app to hold ACTIVITY_RECOGNITION (or BODY_SENSORS)
 * before it can start a foreground service of type `health`. We never actually
 * read the step sensor — Health Connect is the source of truth — but the OS
 * enforces this permission as a gate regardless.
 */
const ensureActivityRecognitionPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android' || Platform.Version < 29) {
    return true;
  }
  if (
    await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION)
  ) {
    return true;
  }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
};

/**
 * Request both POST_NOTIFICATIONS and Health Connect Steps read permission.
 * Returns `true` only when every required permission is granted.
 */
export type PermissionRequestOutcome =
  | { ok: true; alreadyGranted: boolean }
  | { ok: false; reason: 'notifications_denied' }
  | { ok: false; reason: 'hc_unsupported' }
  | { ok: false; reason: 'hc_not_installed' }
  | { ok: false; reason: 'hc_needs_update' }
  | { ok: false; reason: 'steps_permission_denied' }
  | { ok: false; reason: 'error'; error?: unknown };

/**
 * Request every permission the step pipeline needs, in the right order, and
 * return a detailed outcome so callers can surface the correct message to the
 * user. This replaces the old silent `Promise<boolean>` result.
 */
export const requestPermissions = async (): Promise<PermissionRequestOutcome> => {
  if (Platform.OS !== 'android') {
    return { ok: false, reason: 'hc_unsupported' };
  }
  if (!(await ensureNotificationPermission())) {
    return { ok: false, reason: 'notifications_denied' };
  }
  await ensureActivityRecognitionPermission().catch(() => false);

  const availability = await getHealthConnectAvailability();
  if (availability === 'unsupported') {
    return { ok: false, reason: 'hc_unsupported' };
  }
  if (availability === 'not_installed') {
    return { ok: false, reason: 'hc_not_installed' };
  }
  if (availability === 'needs_update') {
    return { ok: false, reason: 'hc_needs_update' };
  }

  const mod = loadModule()!;
  try {
    const already = await mod.getGrantedPermissions();
    if (already.some(p => p.accessType === 'read' && p.recordType === 'Steps')) {
      return { ok: true, alreadyGranted: true };
    }
    const granted = await mod.requestPermission(REQUIRED_PERMISSIONS);
    if (granted.some(p => p.accessType === 'read' && p.recordType === 'Steps')) {
      return { ok: true, alreadyGranted: false };
    }
    return { ok: false, reason: 'steps_permission_denied' };
  } catch (error) {
    return { ok: false, reason: 'error', error };
  }
};

export const hasPermissions = async (): Promise<boolean> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return false;
  }
  try {
    const granted = await mod.getGrantedPermissions();
    return granted.some(p => p.accessType === 'read' && p.recordType === 'Steps');
  } catch {
    return false;
  }
};

/**
 * Today's steps (midnight → now). Returns null when Health Connect is
 * unavailable or permission has been revoked — callers should fall back to the
 * last known value from Firestore / store rather than showing 0.
 */
export const getTodaySteps = async (): Promise<number | null> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return null;
  }
  if (!(await hasPermissions())) {
    return null;
  }

  const startTime = dayjs().startOf('day').toISOString();
  const endTime = dayjs().toISOString();

  try {
    if (mod.aggregateRecord) {
      const aggregate = await mod.aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: { operator: 'between', startTime, endTime },
      });
      const total = Number(aggregate?.COUNT_TOTAL ?? 0);
      if (Number.isFinite(total)) {
        return normalize(total);
      }
    }

    const { records } = await mod.readRecords('Steps', {
      timeRangeFilter: { operator: 'between', startTime, endTime },
    });
    return records.reduce((sum, r) => sum + normalize(r.count), 0);
  } catch {
    return null;
  }
};

/** Steps for a specific date (YYYY-MM-DD). */
export const getStepsByDate = async (dateKey: string): Promise<number | null> => {
  const range = await getStepsRange(dateKey, dateKey);
  if (range == null) {
    return null;
  }
  return normalize(range[dateKey] ?? 0);
};

/** Aggregated step counts keyed by YYYY-MM-DD, for a date range (inclusive). */
export const getStepsRange = async (
  startDate: string,
  endDate: string,
): Promise<Record<string, number> | null> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return null;
  }
  if (!(await hasPermissions())) {
    return null;
  }

  const startTime = dayjs(startDate).startOf('day').toISOString();
  const endTime = dayjs(endDate).endOf('day').toISOString();

  try {
    const { records } = await mod.readRecords('Steps', {
      timeRangeFilter: { operator: 'between', startTime, endTime },
      pageSize: 1000,
    });
    const byDate: Record<string, number> = {};
    for (const record of records ?? []) {
      const count = normalize(record?.count);
      if (count <= 0) continue;
      const dateKey = dayjs(record.startTime).format('YYYY-MM-DD');
      byDate[dateKey] = (byDate[dateKey] ?? 0) + count;
    }
    return byDate;
  } catch {
    return null;
  }
};

export type SyncOutcome =
  | { ok: true; steps: number }
  | { ok: false; reason: 'unavailable' | 'no_permission' | 'read_failed' };

/**
 * End-to-end sync: read today's step count from Health Connect and persist it
 * to Firestore. Also pushes the value to the native foreground service so the
 * notification reflects the authoritative number.
 *
 * Safe to call from anywhere — foreground hooks, settings "sync now" button,
 * or the background WorkManager task. It's idempotent.
 */
export const syncSteps = async (userId: string | null): Promise<SyncOutcome> => {
  if (!isHealthConnectAvailable()) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!(await hasPermissions())) {
    return { ok: false, reason: 'no_permission' };
  }
  const steps = await getTodaySteps();
  if (steps == null) {
    return { ok: false, reason: 'read_failed' };
  }

  await setNativeStepCount(steps).catch(() => {});

  if (userId) {
    await saveStepsEntry(userId, dayjs().format('YYYY-MM-DD'), steps).catch(() => {});
  }

  return { ok: true, steps };
};
