import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAuth } from '../context/AuthContext';
import {
  getDailyData,
  getDailyLogsRange,
  saveDailyStepsMerged,
  getUserGoals,
  listenToDailyData,
  saveDailyData,
  saveGoals,
  type StepSource,
} from '../services/firestoreService';
import {
  authorizeGoogleFit,
  getGoogleFitStatus,
  syncGoogleFitSteps,
} from '../services/googleFitService';
import {
  ensureHealthConnectReady,
  getHistoricalStepsFromHealthConnect,
  getTodayStepsFromHealthConnect,
  hasHealthConnectPermission,
} from '../services/healthConnectService';
import { storageService } from '../services/storageService';
import { setNativeStepCount, setNativeStepGoal } from '../services/stepService';
import type { DailyLog } from '../store/types';
import { useHealthStore } from '../store/useHealthStore';
import { getTodayKey } from '../utils/date';
import { showErrorAlert } from '../utils/userFeedback';

type SyncPayload = {
  date: string;
  steps: number;
  water: number;
  stepGoal: number;
  waterGoal: number;
  waterEntries: Array<{ id: string; amount: number; timestamp: string }>;
};

const HC_REFRESH_MS = 15 * 60 * 1000; // 15 minutes
const FIRESTORE_SAVE_DEBOUNCE_MS = 1500;

const toSyncKey = (payload: SyncPayload): string =>
  JSON.stringify({
    date: payload.date,
    steps: payload.steps,
    water: payload.water,
    stepGoal: payload.stepGoal,
    waterGoal: payload.waterGoal,
    waterEntries: payload.waterEntries.map(entry => `${entry.id}:${entry.amount}`),
  });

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

export const useHealthSync = (): void => {
  const { user, isAuthenticated } = useAuth();
  const activeUser = isAuthenticated ? user : null;
  const hydrateDailyData = useHealthStore(state => state.hydrateDailyData);
  const setGoals = useHealthStore(state => state.setGoals);
  const setSteps = useHealthStore(state => state.setSteps);
  const markCloudSync = useHealthStore(state => state.markCloudSync);

  const lastRemoteSyncKey = useRef('');
  const isApplyingRemoteUpdate = useRef(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firestoreDisabledRef = useRef(false);
  const didShowGoogleFitFallbackRef = useRef(false);
  const lastPushedStepsRef = useRef<number>(-1);
  const lastStepSourceRef = useRef<StepSource>('sensor');

  useEffect(() => {
    if (!activeUser) {
      return;
    }

    const dateKey = getTodayKey();
    let isMounted = true;
    let unsubscribeRemote: (() => void) | null = null;
    let hcInterval: ReturnType<typeof setInterval> | null = null;
    let appStateSub: { remove: () => void } | null = null;

    const pushStepsToNativeIfNewer = (steps: number) => {
      const normalized = Math.max(0, Math.floor(steps));
      if (normalized === lastPushedStepsRef.current) {
        return;
      }
      lastPushedStepsRef.current = normalized;
      setNativeStepCount(normalized).catch(() => {});
    };

    const applyHealthConnectSnapshot = async (): Promise<number | null> => {
      if (!(await ensureHealthConnectReady())) {
        return null;
      }
      if (!(await hasHealthConnectPermission())) {
        return null;
      }
      const hcSteps = await getTodayStepsFromHealthConnect();
      if (hcSteps == null) {
        return null;
      }

      lastStepSourceRef.current = 'health_connect';
      isApplyingRemoteUpdate.current = true;
      // Health Connect is authoritative — trust its value directly.
      setSteps(hcSteps, dateKey);
      isApplyingRemoteUpdate.current = false;

      pushStepsToNativeIfNewer(hcSteps);
      return hcSteps;
    };

    const bootstrap = async () => {
      let remoteDaily = null;
      let remoteGoals = null;

      try {
        [remoteDaily, remoteGoals] = await Promise.all([
          getDailyData(activeUser.uid, dateKey),
          getUserGoals(activeUser.uid),
        ]);
      } catch {
        firestoreDisabledRef.current = true;
      }

      if (!isMounted) {
        return;
      }

      if (remoteGoals) {
        isApplyingRemoteUpdate.current = true;
        setGoals(remoteGoals, dateKey);
        isApplyingRemoteUpdate.current = false;
      }

      if (!firestoreDisabledRef.current) {
        const { startDate, endDate } = getDateRangeWindow(365);
        const remoteDailyHistory = await getDailyLogsRange(
          activeUser.uid,
          startDate,
          endDate,
        );
        if (isMounted) {
          const historyEntries = Object.entries(remoteDailyHistory).sort(
            ([left], [right]) => left.localeCompare(right),
          );
          if (historyEntries.length > 0) {
            isApplyingRemoteUpdate.current = true;
            historyEntries.forEach(([date, dailyLog]: [string, DailyLog]) => {
              hydrateDailyData(dailyLog, { dateKey: date, mergeStrategy: 'max' });
            });
            isApplyingRemoteUpdate.current = false;
            markCloudSync();
          }
        }
      }

      if (remoteDaily) {
        const localState = useHealthStore.getState();
        const mergedPayload: SyncPayload = {
          date: dateKey,
          steps: Math.max(localState.steps, remoteDaily.steps),
          water: Math.max(localState.water, remoteDaily.water),
          stepGoal: remoteDaily.stepGoal ?? localState.stepGoal,
          waterGoal: remoteDaily.waterGoal ?? localState.waterGoal,
          waterEntries: [
            ...(localState.waterEntriesByDate[dateKey] ?? []),
            ...(remoteDaily.waterEntries ?? []),
          ].filter(
            (entry, index, source) =>
              source.findIndex(candidate => candidate.id === entry.id) === index,
          ),
        };

        isApplyingRemoteUpdate.current = true;
        hydrateDailyData(mergedPayload, { dateKey, mergeStrategy: 'max' });
        pushStepsToNativeIfNewer(mergedPayload.steps);
        markCloudSync();
        isApplyingRemoteUpdate.current = false;
        lastRemoteSyncKey.current = toSyncKey(mergedPayload);
      }

      // Health Connect is the PRIMARY source. Authorize + pull today's snapshot.
      const hcReady = await ensureHealthConnectReady();
      if (hcReady) {
        await applyHealthConnectSnapshot();
        // Backfill last 30 days from Health Connect history.
        const { startDate, endDate } = getDateRangeWindow(30);
        const hcHistory = await getHistoricalStepsFromHealthConnect(startDate, endDate);
        if (isMounted && hcHistory) {
          isApplyingRemoteUpdate.current = true;
          Object.entries(hcHistory).forEach(([date, steps]) => {
            hydrateDailyData(
              { date, steps },
              { dateKey: date, mergeStrategy: 'max' },
            );
          });
          isApplyingRemoteUpdate.current = false;
        }
      }

      // Google Fit remains a secondary / legacy fallback (only when HC is
      // unavailable on the device). It does NOT override HC values.
      if (!hcReady) {
        const googleFitAuthorized = await authorizeGoogleFit();
        if (!googleFitAuthorized && !didShowGoogleFitFallbackRef.current) {
          didShowGoogleFitFallbackRef.current = true;
          showErrorAlert(
            'Google Fit sync is unavailable right now. We will continue tracking steps from your device.',
            'Google Fit Unavailable',
          );
        }
        const googleFitStatus = await getGoogleFitStatus();
        const localStepHistory = useHealthStore.getState().stepsHistory;
        const restoredSteps = await syncGoogleFitSteps({
          userId: activeUser.uid,
          days: 365,
          localStepsByDate: localStepHistory,
        });
        if (googleFitStatus.available && googleFitStatus.authorized) {
          await storageService.set(
            storageService.keys.GOOGLE_FIT_LAST_RESTORE_SYNC_AT,
            new Date().toISOString(),
          );
        }

        if (isMounted) {
          const entries = Object.entries(restoredSteps);
          if (entries.length > 0) {
            lastStepSourceRef.current = 'google_fit';
            isApplyingRemoteUpdate.current = true;
            entries.forEach(([date, steps]) => {
              hydrateDailyData(
                { date, steps },
                { dateKey: date, mergeStrategy: 'max' },
              );
            });
            const todaySynced = restoredSteps[dateKey];
            if (todaySynced && todaySynced > 0) {
              pushStepsToNativeIfNewer(todaySynced);
            }
            isApplyingRemoteUpdate.current = false;
          }
        }
      }

      if (isMounted && !firestoreDisabledRef.current) {
        unsubscribeRemote = listenToDailyData(
          activeUser.uid,
          dailyLog => {
            if (!isMounted || !dailyLog) {
              return;
            }

            const localState = useHealthStore.getState();
            const mergedPayload: SyncPayload = {
              date: dateKey,
              steps: Math.max(localState.steps, dailyLog.steps),
              water: Math.max(localState.water, dailyLog.water),
              stepGoal: dailyLog.stepGoal,
              waterGoal: dailyLog.waterGoal,
              waterEntries: [
                ...(localState.waterEntriesByDate[dateKey] ?? []),
                ...(dailyLog.waterEntries ?? []),
              ].filter(
                (entry, index, source) =>
                  source.findIndex(candidate => candidate.id === entry.id) === index,
              ),
            };

            const nextKey = toSyncKey(mergedPayload);
            if (nextKey === lastRemoteSyncKey.current) {
              return;
            }

            isApplyingRemoteUpdate.current = true;
            hydrateDailyData(mergedPayload, { dateKey, mergeStrategy: 'max' });
            pushStepsToNativeIfNewer(mergedPayload.steps);
            markCloudSync();
            isApplyingRemoteUpdate.current = false;
            lastRemoteSyncKey.current = nextKey;
          },
          dateKey,
        );
      }

      // Periodic Health Connect refresh — keeps the store aligned with the
      // authoritative source while the app is in the foreground.
      hcInterval = setInterval(() => {
        applyHealthConnectSnapshot().catch(() => {});
      }, HC_REFRESH_MS);

      // Also refresh whenever the app returns to the foreground.
      appStateSub = AppState.addEventListener(
        'change',
        (next: AppStateStatus) => {
          if (next === 'active') {
            applyHealthConnectSnapshot().catch(() => {});
          }
        },
      );
    };

    bootstrap().catch(() => {
      firestoreDisabledRef.current = true;
    });

    setNativeStepGoal(useHealthStore.getState().stepGoal).catch(() => {});

    const unsubscribeStore = useHealthStore.subscribe((state, previousState) => {
      if (state.stepGoal !== previousState.stepGoal) {
        setNativeStepGoal(state.stepGoal).catch(() => {});
      }
      if (state.steps !== previousState.steps) {
        // Push to native only when value ACTUALLY changes to a new number.
        // This avoids the JS ↔ native feedback loop from sensor events.
        pushStepsToNativeIfNewer(state.steps);
      }

      if (firestoreDisabledRef.current) {
        return;
      }

      const payload: SyncPayload = {
        date: dateKey,
        steps: state.steps,
        water: state.water,
        stepGoal: state.stepGoal,
        waterGoal: state.waterGoal,
        waterEntries: state.waterEntriesByDate[dateKey] ?? [],
      };
      const previousPayload: SyncPayload = {
        date: dateKey,
        steps: previousState.steps,
        water: previousState.water,
        stepGoal: previousState.stepGoal,
        waterGoal: previousState.waterGoal,
        waterEntries: previousState.waterEntriesByDate[dateKey] ?? [],
      };

      const nextKey = toSyncKey(payload);
      if (nextKey === toSyncKey(previousPayload)) {
        return;
      }

      if (!isMounted || isApplyingRemoteUpdate.current || nextKey === lastRemoteSyncKey.current) {
        return;
      }

      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }

      saveTimeout.current = setTimeout(async () => {
        try {
          await Promise.all([
            saveDailyData(activeUser.uid, payload, dateKey),
            saveDailyStepsMerged(
              activeUser.uid,
              dateKey,
              payload.steps,
              lastStepSourceRef.current,
            ),
            saveGoals(activeUser.uid, {
              stepGoal: payload.stepGoal,
              waterGoal: payload.waterGoal,
            }),
          ]);
          markCloudSync();
          lastRemoteSyncKey.current = nextKey;
        } catch {
          firestoreDisabledRef.current = true;
        }
      }, FIRESTORE_SAVE_DEBOUNCE_MS);
    });

    return () => {
      isMounted = false;
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
      if (hcInterval) {
        clearInterval(hcInterval);
      }
      appStateSub?.remove();
      unsubscribeRemote?.();
      unsubscribeStore();
    };
  }, [activeUser, hydrateDailyData, markCloudSync, setGoals, setSteps]);
};
