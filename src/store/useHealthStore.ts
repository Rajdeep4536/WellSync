import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { storageService } from '../services/storageService';
import { getTodayKey } from '../utils/date';
import {
  AppPreferences,
  CombinedDailyHistory,
  DailyLog,
  DEFAULT_PREFERENCES,
  withPreferenceDefaults,
  HealthState,
  WaterEntry,
} from './types';

const toSafeNumber = (value: number): number => {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.round(value));
};

const uniqueWaterEntries = (entries: WaterEntry[]): WaterEntry[] => {
  const seen = new Set<string>();

  return entries
    .filter(entry => {
      if (seen.has(entry.id)) {
        return false;
      }
      seen.add(entry.id);
      return true;
    })
    .sort((left, right) => left.timestamp.localeCompare(right.timestamp));
};

const buildDailyLog = (
  date: string,
  state: Pick<
    HealthState,
    'steps' | 'water' | 'stepGoal' | 'waterGoal' | 'waterEntriesByDate' | 'dailyLogs'
  >,
  override?: Partial<DailyLog>,
): DailyLog => ({
  date,
  steps: override?.steps ?? state.dailyLogs[date]?.steps ?? state.steps,
  water: override?.water ?? state.dailyLogs[date]?.water ?? state.water,
  stepGoal: override?.stepGoal ?? state.dailyLogs[date]?.stepGoal ?? state.stepGoal,
  waterGoal: override?.waterGoal ?? state.dailyLogs[date]?.waterGoal ?? state.waterGoal,
  waterEntries: uniqueWaterEntries(
    override?.waterEntries ??
      state.dailyLogs[date]?.waterEntries ??
      state.waterEntriesByDate[date] ??
      [],
  ),
  updatedAt: override?.updatedAt ?? new Date().toISOString(),
  userId: override?.userId ?? state.dailyLogs[date]?.userId,
});

const INITIAL_DATE = getTodayKey();
const INITIAL_STATE = {
  steps: 0,
  water: 0,
  stepGoal: 8000,
  waterGoal: 2500,
  stepsHistory: { [INITIAL_DATE]: 0 } as Record<string, number>,
  waterHistory: { [INITIAL_DATE]: 0 } as Record<string, number>,
  waterEntriesByDate: { [INITIAL_DATE]: [] } as Record<string, WaterEntry[]>,
  dailyLogs: {} as Record<string, DailyLog>,
  lastTrackedDate: INITIAL_DATE,
  lastCloudSyncAt: undefined as string | undefined,
  preferences: { ...DEFAULT_PREFERENCES } as AppPreferences,
};

export const useHealthStore = create<HealthState>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      setSteps: (value, dateKey = getTodayKey()) =>
        set(state => {
          const nextSteps = toSafeNumber(value);
          const waterEntries = state.waterEntriesByDate[dateKey] ?? [];
          const currentWater =
            dateKey === state.lastTrackedDate
              ? state.water
              : state.waterHistory[dateKey] ?? state.dailyLogs[dateKey]?.water ?? 0;
          const nextLog = buildDailyLog(dateKey, state, {
            steps: nextSteps,
            water: currentWater,
            waterEntries,
          });

          return {
            steps: dateKey === getTodayKey() ? nextSteps : state.steps,
            stepsHistory: { ...state.stepsHistory, [dateKey]: nextSteps },
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
            lastTrackedDate: getTodayKey(),
          };
        }),

      addWater: (ml, options) =>
        set(state => {
          const dateKey = options?.dateKey ?? getTodayKey();
          const amount = toSafeNumber(ml);
          const entry: WaterEntry = {
            id: `${dateKey}:${options?.timestamp ?? new Date().toISOString()}:${amount}`,
            amount,
            timestamp: options?.timestamp ?? new Date().toISOString(),
          };
          const currentWater =
            dateKey === state.lastTrackedDate
              ? state.water
              : state.waterHistory[dateKey] ?? state.dailyLogs[dateKey]?.water ?? 0;
          const nextEntries = uniqueWaterEntries([
            ...(state.waterEntriesByDate[dateKey] ?? []),
            entry,
          ]);
          const nextWater = toSafeNumber(currentWater + amount);
          const nextLog = buildDailyLog(dateKey, state, {
            water: nextWater,
            steps:
              dateKey === state.lastTrackedDate
                ? state.steps
                : state.stepsHistory[dateKey] ?? state.dailyLogs[dateKey]?.steps ?? 0,
            waterEntries: nextEntries,
          });

          return {
            water: dateKey === getTodayKey() ? nextWater : state.water,
            waterHistory: { ...state.waterHistory, [dateKey]: nextWater },
            waterEntriesByDate: { ...state.waterEntriesByDate, [dateKey]: nextEntries },
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
            lastTrackedDate: getTodayKey(),
          };
        }),

      setGoals: (goals, dateKey = getTodayKey()) =>
        set(state => {
          const nextStepGoal =
            goals.stepGoal !== undefined ? toSafeNumber(goals.stepGoal) : state.stepGoal;
          const nextWaterGoal =
            goals.waterGoal !== undefined ? toSafeNumber(goals.waterGoal) : state.waterGoal;
          const nextLog = buildDailyLog(dateKey, state, {
            stepGoal: nextStepGoal,
            waterGoal: nextWaterGoal,
          });

          return {
            stepGoal: nextStepGoal,
            waterGoal: nextWaterGoal,
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
          };
        }),

      setPreferences: patch =>
        set(state => ({
          preferences: { ...state.preferences, ...patch },
        })),

      hydrateDailyData: (payload, options) =>
        set(state => {
          const dateKey = options?.dateKey ?? getTodayKey();
          const mergeStrategy = options?.mergeStrategy ?? 'max';
          const prevLog =
            state.dailyLogs[dateKey] ??
            buildDailyLog(dateKey, state, {
              steps: state.stepsHistory[dateKey] ?? 0,
              water: state.waterHistory[dateKey] ?? 0,
            });
          const nextSteps =
            payload.steps === undefined
              ? prevLog.steps
              : mergeStrategy === 'max'
                ? Math.max(prevLog.steps, toSafeNumber(payload.steps))
                : toSafeNumber(payload.steps);
          const nextWater =
            payload.water === undefined
              ? prevLog.water
              : mergeStrategy === 'max'
                ? Math.max(prevLog.water, toSafeNumber(payload.water))
                : toSafeNumber(payload.water);
          const nextWaterEntries = uniqueWaterEntries([
            ...prevLog.waterEntries,
            ...(payload.waterEntries ?? []),
          ]);
          const nextLog: DailyLog = {
            ...prevLog,
            ...payload,
            date: dateKey,
            steps: nextSteps,
            water: nextWater,
            stepGoal: toSafeNumber(payload.stepGoal ?? prevLog.stepGoal),
            waterGoal: toSafeNumber(payload.waterGoal ?? prevLog.waterGoal),
            waterEntries: nextWaterEntries,
            updatedAt: payload.updatedAt ?? new Date().toISOString(),
          };

          return {
            steps: dateKey === getTodayKey() ? nextLog.steps : state.steps,
            water: dateKey === getTodayKey() ? nextLog.water : state.water,
            stepGoal: nextLog.stepGoal,
            waterGoal: nextLog.waterGoal,
            stepsHistory: { ...state.stepsHistory, [dateKey]: nextLog.steps },
            waterHistory: { ...state.waterHistory, [dateKey]: nextLog.water },
            waterEntriesByDate: { ...state.waterEntriesByDate, [dateKey]: nextWaterEntries },
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
            lastTrackedDate: getTodayKey(),
          };
        }),

      replaceTodayFromSnapshot: (snapshot, dateKey = getTodayKey()) =>
        set(state => {
          const nextLog = {
            ...snapshot,
            date: dateKey,
            waterEntries: uniqueWaterEntries(snapshot.waterEntries ?? []),
          };

          return {
            steps: nextLog.steps,
            water: nextLog.water,
            stepGoal: nextLog.stepGoal,
            waterGoal: nextLog.waterGoal,
            stepsHistory: { ...state.stepsHistory, [dateKey]: nextLog.steps },
            waterHistory: { ...state.waterHistory, [dateKey]: nextLog.water },
            waterEntriesByDate: {
              ...state.waterEntriesByDate,
              [dateKey]: nextLog.waterEntries,
            },
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
            lastTrackedDate: dateKey,
          };
        }),

      resetDaily: (dateKey = getTodayKey()) =>
        set(state => {
          const nextLog = buildDailyLog(dateKey, state, {
            steps: 0,
            water: 0,
            waterEntries: [],
          });

          return {
            steps: 0,
            water: 0,
            stepsHistory: { ...state.stepsHistory, [dateKey]: 0 },
            waterHistory: { ...state.waterHistory, [dateKey]: 0 },
            waterEntriesByDate: { ...state.waterEntriesByDate, [dateKey]: [] },
            dailyLogs: { ...state.dailyLogs, [dateKey]: nextLog },
            lastTrackedDate: dateKey,
          };
        }),

      checkAndHandleDayRollover: () => {
        const today = getTodayKey();
        const state = get();

        if (state.lastTrackedDate !== today) {
          get().resetDaily(today);
          return;
        }

        const todayLog = buildDailyLog(today, state);
        set({
          dailyLogs: { ...state.dailyLogs, [today]: todayLog },
          stepsHistory: { ...state.stepsHistory, [today]: todayLog.steps },
          waterHistory: { ...state.waterHistory, [today]: todayLog.water },
          waterEntriesByDate: {
            ...state.waterEntriesByDate,
            [today]: todayLog.waterEntries,
          },
        });
      },

      markCloudSync: (timestamp = new Date().toISOString()) =>
        set({ lastCloudSyncAt: timestamp }),

      clearStore: () =>
        set({
          ...INITIAL_STATE,
          lastTrackedDate: getTodayKey(),
          stepsHistory: { [getTodayKey()]: 0 },
          waterHistory: { [getTodayKey()]: 0 },
          waterEntriesByDate: { [getTodayKey()]: [] },
          preferences: { ...DEFAULT_PREFERENCES },
        }),
    }),
    {
      name: storageService.keys.HEALTH_STORE,
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: persistedState => persistedState as HealthState,
      // Default persist merge is shallow, so an older persisted `preferences`
      // object (missing newer fields like stepLengthM) would replace the
      // defaults wholesale. Deep-merge preferences over the defaults instead.
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<HealthState>;
        return {
          ...currentState,
          ...persisted,
          preferences: withPreferenceDefaults(persisted.preferences),
        };
      },
    },
  ),
);

export const useCombinedHistory = (): CombinedDailyHistory =>
  useHealthStore(state => {
    const keys = Array.from(
      new Set([
        ...Object.keys(state.stepsHistory),
        ...Object.keys(state.waterHistory),
        ...Object.keys(state.waterEntriesByDate),
      ]),
    ).sort();

    return keys.reduce<CombinedDailyHistory>((accumulator, dateKey) => {
      accumulator[dateKey] = {
        steps: state.stepsHistory[dateKey] ?? 0,
        water: state.waterHistory[dateKey] ?? 0,
        waterEntries: state.waterEntriesByDate[dateKey] ?? [],
      };
      return accumulator;
    }, {});
  });
