import dayjs from 'dayjs';
import GoogleFit, {
  BucketUnit,
  type StepsResponse,
  Scopes,
} from 'react-native-google-fit';

import {
  getDailyStepsRange,
  saveDailyStepsBatchMerged,
  type StepSource,
} from './firestoreService';

export type HistoricalSteps = Record<string, number>;
export type GoogleFitStatus = {
  available: boolean;
  authorized: boolean;
};

const normalizeSteps = (value: number): number => {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
};

const GOOGLE_FIT_OPTIONS = {
  scopes: [Scopes.FITNESS_ACTIVITY_READ, Scopes.FITNESS_ACTIVITY_WRITE],
};

const mapToDailyMax = (samples: StepsResponse[]): HistoricalSteps => {
  const byDate: HistoricalSteps = {};
  for (const sample of samples) {
    for (const step of sample.steps ?? []) {
      const dateKey = dayjs(step.date).format('YYYY-MM-DD');
      const count = normalizeSteps(step.value);
      byDate[dateKey] = Math.max(byDate[dateKey] ?? 0, count);
    }
  }
  return byDate;
};

const getDailySamples = async (startDate: string, endDate: string): Promise<HistoricalSteps> => {
  const samples = await GoogleFit.getDailyStepCountSamples({
    startDate: dayjs(startDate).startOf('day').toISOString(),
    endDate: dayjs(endDate).endOf('day').toISOString(),
    bucketUnit: BucketUnit.DAY,
    bucketInterval: 1,
  });
  return mapToDailyMax(samples ?? []);
};

const mergeDailyMaps = (left: HistoricalSteps, right: HistoricalSteps): HistoricalSteps => {
  const merged: HistoricalSteps = { ...left };
  Object.entries(right).forEach(([dateKey, steps]) => {
    merged[dateKey] = Math.max(normalizeSteps(merged[dateKey] ?? 0), normalizeSteps(steps));
  });
  return merged;
};

const getDailySamplesChunked = async (
  startDate: string,
  endDate: string,
  chunkDays = 30,
): Promise<HistoricalSteps> => {
  const safeChunkDays = Math.max(7, chunkDays);
  let cursor = dayjs(startDate).startOf('day');
  const end = dayjs(endDate).endOf('day');
  let merged: HistoricalSteps = {};

  while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
    const chunkStart = cursor.startOf('day');
    const tentativeEnd = chunkStart.add(safeChunkDays - 1, 'day').endOf('day');
    const chunkEnd = tentativeEnd.isBefore(end) ? tentativeEnd : end;

    const chunkMap = await getDailySamples(
      chunkStart.format('YYYY-MM-DD'),
      chunkEnd.format('YYYY-MM-DD'),
    );
    merged = mergeDailyMaps(merged, chunkMap);

    cursor = chunkEnd.add(1, 'day').startOf('day');
  }

  return merged;
};

export const authorizeGoogleFit = async (): Promise<boolean> => {
  try {
    const result = await GoogleFit.authorize(GOOGLE_FIT_OPTIONS);
    return !!result.success;
  } catch {
    return false;
  }
};

export const getGoogleFitStatus = async (): Promise<GoogleFitStatus> => {
  try {
    await GoogleFit.checkIsAuthorized();
    return { available: true, authorized: !!GoogleFit.isAuthorized };
  } catch {
    return { available: false, authorized: false };
  }
};

export const getTodayStepsFromGoogleFit = async (): Promise<number> => {
  const status = await getGoogleFitStatus();
  if (!status.available || !status.authorized) {
    return 0;
  }
  const today = dayjs().format('YYYY-MM-DD');
  const map = await getDailySamples(today, today);
  return normalizeSteps(map[today] ?? 0);
};

export const getHistoricalStepsFromGoogleFit = async (
  startDate: string,
  endDate: string,
): Promise<HistoricalSteps> => {
  const status = await getGoogleFitStatus();
  if (!status.available || !status.authorized) {
    return {};
  }
  return getDailySamplesChunked(startDate, endDate, 30);
};

type SyncStepsParams = {
  userId: string;
  days?: number;
  localStepsByDate?: HistoricalSteps;
};

export const syncGoogleFitSteps = async ({
  userId,
  days = 30,
  localStepsByDate = {},
}: SyncStepsParams): Promise<HistoricalSteps> => {
  if (!userId) {
    return {};
  }

  const endDate = dayjs().format('YYYY-MM-DD');
  const startDate = dayjs()
    .subtract(Math.max(1, days) - 1, 'day')
    .format('YYYY-MM-DD');

  // Firestore reads may be blocked by security rules in some builds.
  // Keep sync functional by falling back to local + Google Fit data.
  let googleFitMap: HistoricalSteps = {};
  let firebaseMap: HistoricalSteps = {};
  try {
    [googleFitMap, firebaseMap] = await Promise.all([
      getHistoricalStepsFromGoogleFit(startDate, endDate),
      getDailyStepsRange(userId, startDate, endDate),
    ]);
  } catch (error) {
    console.warn('[GoogleFit] Range read fallback (local + fit only):', error);
    googleFitMap = await getHistoricalStepsFromGoogleFit(startDate, endDate);
    firebaseMap = {};
  }

  const keys = new Set<string>([
    ...Object.keys(localStepsByDate),
    ...Object.keys(googleFitMap),
    ...Object.keys(firebaseMap),
  ]);

  const merged: HistoricalSteps = {};
  const writes: Array<{ date: string; steps: number; source: StepSource }> = [];

  keys.forEach(dateKey => {
    const local = normalizeSteps(localStepsByDate[dateKey] ?? 0);
    const fit = normalizeSteps(googleFitMap[dateKey] ?? 0);
    const cloud = normalizeSteps(firebaseMap[dateKey] ?? 0);
    const next = Math.max(local, fit, cloud);
    if (next <= 0) {
      return;
    }
    merged[dateKey] = next;
    const source: StepSource = fit >= next ? 'google_fit' : 'sensor';
    writes.push({ date: dateKey, steps: next, source });
  });

  if (writes.length > 0) {
    try {
      await saveDailyStepsBatchMerged(userId, writes);
    } catch (error) {
      // Do not fail user-facing sync if cloud writes are denied.
      // Local store will still be hydrated by caller with merged values.
      console.warn('[GoogleFit] Cloud write skipped, keeping local merge:', error);
    }
  }

  return merged;
};
