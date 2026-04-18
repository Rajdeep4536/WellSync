import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

import type { AuthUser } from '../types/authUser';
import { formatErrorMessage } from '../utils/errorMessages';
import { getTodayKey } from '../utils/date';
import type { DailyLog, GoalSettings, WaterEntry } from '../store/types';

export type DailyLogData = DailyLog & {
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
};
export type StepSource = 'sensor' | 'google_fit' | 'health_connect';
export type WaterReminderSettings = {
  enabled: boolean;
  interval: number; // minutes
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
};

type UserProfilePayload = {
  uid: string;
  email: string | null;
  name: string | null;
  provider: 'email' | 'google';
  goals?: GoalSettings;
};

const MAX_RETRIES = 3;

const userRootRef = (userId: string) => firestore().collection('users').doc(userId);
const profileRef = (userId: string) => userRootRef(userId).collection('profile').doc('main');
const dailyLogRef = (userId: string, dateKey = getTodayKey()) =>
  userRootRef(userId).collection('dailyLogs').doc(dateKey);
const dailyStepsRef = (userId: string, dateKey = getTodayKey()) =>
  userRootRef(userId).collection('dailySteps').doc(dateKey);
// Spec path: users/{userId}/steps/{date} with { steps, lastSyncedAt, source }.
// This is the canonical source-of-truth collection written by the step pipeline.
const stepsDocRef = (userId: string, dateKey = getTodayKey()) =>
  userRootRef(userId).collection('steps').doc(dateKey);
const waterReminderRef = (userId: string) =>
  userRootRef(userId).collection('settings').doc('waterReminder');

const wait = async (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

const isPermissionDenied = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const typed = error as { code?: string; message?: string };
  const message = typeof typed.message === 'string' ? typed.message : '';
  const normalizedMessage = message.toLowerCase();
  return (
    typed.code === 'firestore/permission-denied' ||
    typed.code === 'permission-denied' ||
    normalizedMessage.includes('permission-denied') ||
    normalizedMessage.includes('insufficient permissions') ||
    message.includes('PERMISSION_DENIED')
  );
};

async function withRetry<T>(
  label: string,
  task: () => Promise<T>,
  retries = MAX_RETRIES,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const result = await task();
      if (attempt > 1) {
        console.log(`[Firestore] ${label} succeeded on retry ${attempt}`);
      }
      return result;
    } catch (error) {
      lastError = error;
      // Permission-denied will never succeed on retry — fail immediately
      if (isPermissionDenied(error)) {
        console.warn(`[Firestore] ${label}: permission denied — skipping retries`);
        break;
      }
      console.warn(`[Firestore] ${label} failed on attempt ${attempt}:`, error);
      if (attempt < retries) {
        await wait(attempt * 400);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`${label} failed`);
}

const sanitizeWaterEntries = (entries?: WaterEntry[]): WaterEntry[] => {
  if (!entries?.length) {
    return [];
  }

  return entries
    .filter(entry => Number.isFinite(entry.amount) && entry.amount > 0 && !!entry.id)
    .map(entry => ({
      id: entry.id,
      amount: Math.round(entry.amount),
      timestamp: entry.timestamp,
    }));
};

const normalizeDailyLog = (
  userId: string,
  dateKey: string,
  data: Partial<DailyLogData>,
): DailyLog => ({
  date: dateKey,
  userId,
  steps: Math.max(0, Math.round(data.steps ?? 0)),
  water: Math.max(0, Math.round(data.water ?? 0)),
  stepGoal: Math.max(1, Math.round(data.stepGoal ?? 8000)),
  waterGoal: Math.max(1, Math.round(data.waterGoal ?? 2500)),
  waterEntries: sanitizeWaterEntries(data.waterEntries),
  updatedAt:
    typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
});

const normalizeTime = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') {
    return fallback;
  }
  const [hourRaw, minuteRaw] = value.split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return fallback;
  }
  const h = Math.max(0, Math.min(23, Math.round(hour)));
  const m = Math.max(0, Math.min(59, Math.round(minute)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const normalizeWaterReminderSettings = (
  payload?: Partial<WaterReminderSettings>,
): WaterReminderSettings => ({
  enabled: !!payload?.enabled,
  interval: Math.max(
    15,
    [15, 30, 45, 60, 120].find(v => v === Math.round(payload?.interval ?? 30)) ?? 30,
  ),
  startTime: normalizeTime(payload?.startTime, '08:00'),
  endTime: normalizeTime(payload?.endTime, '22:00'),
  updatedAt:
    typeof payload?.updatedAt === 'string' ? payload.updatedAt : new Date().toISOString(),
});

const writeUserProfile = async (payload: UserProfilePayload) => {
  const { uid, email, name, provider, goals } = payload;
  await withRetry('writeUserProfile', () =>
    Promise.all([
      userRootRef(uid).set(
        {
          uid,
          email,
          name,
          provider,
          updatedAt: firestore.FieldValue.serverTimestamp(),
          createdAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      ),
      profileRef(uid).set(
        {
          uid,
          email,
          name,
          provider,
          goals,
          updatedAt: firestore.FieldValue.serverTimestamp(),
          createdAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      ),
    ]),
  );
};

export const writeEmailSignupUserRoot = async (user: AuthUser): Promise<void> => {
  await writeUserProfile({
    uid: user.uid,
    email: user.email ?? null,
    name: user.name ?? null,
    provider: 'email',
  });
};

export const ensureGoogleUserRoot = async (user: AuthUser): Promise<void> => {
  await writeUserProfile({
    uid: user.uid,
    email: user.email ?? null,
    name: user.name ?? null,
    provider: 'google',
  });
};

export const ensureUserProfile = async (user: AuthUser): Promise<void> => {
  await writeUserProfile({
    uid: user.uid,
    email: user.email ?? null,
    name: user.name ?? null,
    provider: user.isPasswordProvider ? 'email' : 'google',
  });
};

export const saveDailyData = async (
  userId: string,
  data: Partial<DailyLog>,
  dateKey = getTodayKey(),
): Promise<void> => {
  if (!userId) {
    console.warn('[Firestore] saveDailyData skipped: missing userId');
    return;
  }

  const payload = {
    userId,
    date: dateKey,
    ...data,
    waterEntries: sanitizeWaterEntries(data.waterEntries),
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };

  await withRetry('saveDailyData', () =>
    dailyLogRef(userId, dateKey).set(payload, { merge: true }),
  );
};

export const saveGoals = async (userId: string, goals: GoalSettings): Promise<void> => {
  if (!userId) {
    console.warn('[Firestore] saveGoals skipped: missing userId');
    return;
  }

  await withRetry('saveGoals', () =>
    profileRef(userId).set(
      {
        goals,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    ),
  );
};

export const getDailyData = async (
  userId: string,
  dateKey = getTodayKey(),
): Promise<DailyLog | null> => {
  if (!userId) {
    return null;
  }

  try {
    const snapshot = await withRetry('getDailyData', () => dailyLogRef(userId, dateKey).get());
    if (!snapshot.exists()) {
      return null;
    }
    return normalizeDailyLog(userId, dateKey, snapshot.data() as Partial<DailyLogData>);
  } catch (error) {
    console.warn('[Firestore] Failed to load daily data:', error);
    return null;
  }
};

export const listenToDailyData = (
  userId: string,
  callback: (data: DailyLog | null) => void,
  dateKey = getTodayKey(),
): (() => void) => {
  if (!userId) {
    return () => {};
  }

  return dailyLogRef(userId, dateKey).onSnapshot(
    snapshot => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      callback(normalizeDailyLog(userId, dateKey, snapshot.data() as Partial<DailyLogData>));
    },
    error => {
      console.warn('[Firestore] listenToDailyData error:', error);
      callback(null);
    },
  );
};

export const getSteps = async (
  userId: string,
  dateKey = getTodayKey(),
): Promise<number | null> => {
  const daily = await getDailyData(userId, dateKey);
  return daily?.steps ?? null;
};

export const saveSteps = async (
  userId: string,
  steps: number,
  dateKey = getTodayKey(),
  source: StepSource = 'sensor',
): Promise<{ success: boolean; error?: string }> => {
  try {
    await Promise.all([
      saveDailyData(userId, { steps }, dateKey),
      saveDailyStepsMerged(userId, dateKey, steps, source),
    ]);
    return { success: true };
  } catch (error) {
    const message = formatErrorMessage(error);
    return { success: false, error: message };
  }
};

export const listenSteps = (
  userId: string,
  callback: (steps: number | null) => void,
  dateKey = getTodayKey(),
) =>
  listenToDailyData(userId, data => {
    callback(data?.steps ?? null);
  }, dateKey);

export const getUserGoals = async (
  userId: string,
): Promise<Partial<GoalSettings> | null> => {
  if (!userId) {
    return null;
  }

  try {
    const snapshot = await withRetry('getUserGoals', () => profileRef(userId).get());
    if (!snapshot.exists()) {
      return null;
    }
    const data = snapshot.data() as { goals?: GoalSettings };
    return data.goals ?? null;
  } catch (error) {
    console.warn('[Firestore] Failed to read goals:', error);
    return null;
  }
};

export const getDailyStepsRange = async (
  userId: string,
  startDate: string,
  endDate: string,
): Promise<Record<string, number>> => {
  if (!userId) {
    return {};
  }

  try {
    const snapshot = await withRetry('getDailyStepsRange', () =>
      userRootRef(userId)
        .collection('dailySteps')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .get(),
    );

    const result: Record<string, number> = {};
    snapshot.forEach(doc => {
      const data = doc.data() as { date?: string; steps?: number };
      const dateKey = data.date ?? doc.id;
      if (!dateKey) {
        return;
      }
      result[dateKey] = Math.max(
        0,
        Math.round(Number.isFinite(data.steps) ? (data.steps as number) : 0),
      );
    });
    return result;
  } catch (error) {
    console.warn('[Firestore] Failed to read daily steps range:', error);
    return {};
  }
};

export const getDailyLogsRange = async (
  userId: string,
  startDate: string,
  endDate: string,
): Promise<Record<string, DailyLog>> => {
  if (!userId) {
    return {};
  }

  try {
    const snapshot = await withRetry('getDailyLogsRange', () =>
      userRootRef(userId)
        .collection('dailyLogs')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .get(),
    );

    const result: Record<string, DailyLog> = {};
    snapshot.forEach(doc => {
      const data = doc.data() as Partial<DailyLogData>;
      const dateKey = data.date ?? doc.id;
      if (!dateKey) {
        return;
      }
      result[dateKey] = normalizeDailyLog(userId, dateKey, data);
    });
    return result;
  } catch (error) {
    console.warn('[Firestore] Failed to read daily logs range:', error);
    return {};
  }
};

export const saveDailyStepsMerged = async (
  userId: string,
  dateKey: string,
  steps: number,
  source: StepSource,
): Promise<void> => {
  if (!userId) {
    return;
  }

  const nextSteps = Math.max(0, Math.round(steps));
  try {
    await withRetry('saveDailyStepsMerged', async () => {
      await firestore().runTransaction(async tx => {
        const [stepsSnapshot, logSnapshot, canonicalSnapshot] = await Promise.all([
          tx.get(dailyStepsRef(userId, dateKey)),
          tx.get(dailyLogRef(userId, dateKey)),
          tx.get(stepsDocRef(userId, dateKey)),
        ]);

        const existingStepDoc =
          (stepsSnapshot.data() as { steps?: number } | undefined)?.steps ?? 0;
        const existingDailyLog =
          (logSnapshot.data() as { steps?: number } | undefined)?.steps ?? 0;
        const existingCanonical =
          (canonicalSnapshot.data() as { steps?: number } | undefined)?.steps ?? 0;

        // Health Connect is authoritative and can legitimately correct values
        // downward (e.g. deduplication). For every other source we take the max
        // to avoid regressions caused by race conditions.
        const merged =
          source === 'health_connect'
            ? nextSteps
            : Math.max(nextSteps, existingStepDoc, existingDailyLog, existingCanonical);

        const now = firestore.FieldValue.serverTimestamp();

        // Canonical spec path: users/{uid}/steps/{date} → { steps, lastSyncedAt }
        tx.set(
          stepsDocRef(userId, dateKey),
          {
            date: dateKey,
            steps: merged,
            source,
            lastSyncedAt: now,
          },
          { merge: true },
        );

        tx.set(
          dailyStepsRef(userId, dateKey),
          {
            date: dateKey,
            steps: merged,
            source,
            updatedAt: now,
          },
          { merge: true },
        );

        tx.set(
          dailyLogRef(userId, dateKey),
          {
            date: dateKey,
            userId,
            steps: merged,
            updatedAt: now,
          },
          { merge: true },
        );
      });
    });
  } catch (error) {
    // Avoid surfacing permission issues as unhandled promise rejections in UI.
    if (isPermissionDenied(error)) {
      console.warn('[Firestore] saveDailyStepsMerged skipped (permission denied).');
      return;
    }
    throw error;
  }
};

export const saveDailyStepsBatchMerged = async (
  userId: string,
  entries: Array<{ date: string; steps: number; source: StepSource }>,
): Promise<void> => {
  if (!userId || entries.length === 0) {
    return;
  }

  for (const entry of entries) {
    try {
      await saveDailyStepsMerged(userId, entry.date, entry.steps, entry.source);
    } catch (error) {
      if (isPermissionDenied(error)) {
        continue;
      }
      throw error;
    }
  }
};

export const getWaterReminderSettings = async (
  userId: string,
): Promise<WaterReminderSettings | null> => {
  if (!userId) {
    return null;
  }
  try {
    const snapshot = await withRetry('getWaterReminderSettings', () => waterReminderRef(userId).get());
    if (!snapshot.exists()) {
      return null;
    }
    return normalizeWaterReminderSettings(snapshot.data() as Partial<WaterReminderSettings>);
  } catch (error) {
    console.warn('[Firestore] Failed to read water reminder settings:', error);
    return null;
  }
};

export const saveWaterReminderSettings = async (
  userId: string,
  settings: Partial<WaterReminderSettings>,
): Promise<void> => {
  if (!userId) {
    return;
  }
  const normalized = normalizeWaterReminderSettings(settings);
  await withRetry('saveWaterReminderSettings', () =>
    waterReminderRef(userId).set(
      {
        ...normalized,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    ),
  );
};

export const listenToWaterReminderSettings = (
  userId: string,
  callback: (settings: WaterReminderSettings | null) => void,
): (() => void) => {
  if (!userId) {
    return () => {};
  }
  return waterReminderRef(userId).onSnapshot(
    snapshot => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      callback(
        normalizeWaterReminderSettings(snapshot.data() as Partial<WaterReminderSettings>),
      );
    },
    error => {
      console.warn('[Firestore] Failed to listen water reminder settings:', error);
      callback(null);
    },
  );
};

const deleteCollectionDocs = async (
  userId: string,
  collectionName: string,
  batchSize = 200,
): Promise<void> => {
  const colRef = userRootRef(userId).collection(collectionName);
  while (true) {
    const snapshot = await colRef.limit(batchSize).get();
    if (snapshot.empty) {
      break;
    }
    const batch = firestore().batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();
  }
};

export const deleteUserFirestoreData = async (userId: string): Promise<void> => {
  if (!userId) {
    return;
  }
  await withRetry('deleteUserFirestoreData', async () => {
    const collections = ['dailyLogs', 'dailySteps', 'profile', 'settings'];
    for (const collectionName of collections) {
      await deleteCollectionDocs(userId, collectionName);
    }
    await userRootRef(userId).delete().catch(() => {});
  });
};
