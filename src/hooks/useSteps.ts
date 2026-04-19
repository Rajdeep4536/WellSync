import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { getTodaySteps, syncSteps } from '../services/healthService';
import { setNativeStepCount } from '../services/stepService';
import { useHealthStore } from '../store/useHealthStore';
import { calculateProgress } from '../utils/calculations';
import { getTodayKey } from '../utils/date';

/**
 * Foreground refresh cadence. WorkManager handles the 15-minute background
 * job; this shorter interval is just so the dashboard stays live while the
 * user has the app open.
 */
const FOREGROUND_REFRESH_MS = 60_000;

export function useSteps(enabled = true) {
  const { user } = useAuth();
  const steps = useHealthStore(state => state.steps);
  const goal = useHealthStore(state => state.stepGoal);
  const setSteps = useHealthStore(state => state.setSteps);
  const checkAndHandleDayRollover = useHealthStore(
    state => state.checkAndHandleDayRollover,
  );
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const applyAuthoritativeSteps = useCallback(
    (next: number) => {
      const current = useHealthStore.getState().steps;
      if (next === current) {
        return;
      }
      // Health Connect is authoritative: trust its value directly. No merge,
      // no max — if HC reports 480 after previously reporting 500 (because a
      // duplicate entry was de-duped), we follow.
      setSteps(next, getTodayKey());
      setNativeStepCount(next).catch(() => {});
    },
    [setSteps],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    checkAndHandleDayRollover();

    let mounted = true;
    let refreshInterval: ReturnType<typeof setInterval> | null = null;

    const refresh = async () => {
      const todaySteps = await getTodaySteps();
      if (!mounted || todaySteps == null) {
        return;
      }
      applyAuthoritativeSteps(todaySteps);
      if (user?.uid) {
        syncSteps(user.uid).catch(() => {});
      }
    };

    refresh().catch(() => {});

    refreshInterval = setInterval(() => {
      refresh().catch(() => {});
    }, FOREGROUND_REFRESH_MS);

    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') {
        refresh().catch(() => {});
      }
    });

    return () => {
      mounted = false;
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
      sub.remove();
    };
  }, [applyAuthoritativeSteps, checkAndHandleDayRollover, enabled, user?.uid]);

  // Surface permission state for the UI (badge / prompt). Not critical —
  // requestPermissions() happens centrally in the bootstrap flow.
  useEffect(() => {
    if (!enabled) {
      return;
    }
    getTodaySteps()
      .then(result => setHasPermission(result != null))
      .catch(() => setHasPermission(false));
  }, [enabled]);

  const progress = calculateProgress(steps, goal);
  const remaining = Math.max(0, goal - steps);
  const isGoalMet = steps >= goal;
  const calories = useMemo(() => Math.round(steps * 0.04), [steps]);
  const distanceKm = useMemo(() => Number((steps * 0.0008).toFixed(2)), [steps]);

  const refreshSteps = useCallback(async () => {
    const next = await getTodaySteps();
    if (next != null) {
      applyAuthoritativeSteps(next);
    }
  }, [applyAuthoritativeSteps]);

  return {
    steps,
    goal,
    progress,
    remaining,
    isGoalMet,
    calories,
    distanceKm,
    hasPermission,
    refreshSteps,
  } as const;
}
