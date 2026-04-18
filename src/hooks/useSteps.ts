import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  readTodaySteps,
  refreshStepsNow,
  requestHealthConnectAccess,
  requestPermissions,
  startBackgroundStepTracking,
  subscribeToSteps,
  type StepSourceName,
} from '../services/stepService';
import { useHealthStore } from '../store/useHealthStore';
import { calculateProgress } from '../utils/calculations';
import { getTodayKey } from '../utils/date';

// Periodic refresh when the app is in foreground. The native foreground service
// handles background tracking; this just keeps the UI aligned with Health Connect.
const FOREGROUND_REFRESH_MS = 60_000;

export function useSteps(enabled = true) {
  const steps = useHealthStore(state => state.steps);
  const goal = useHealthStore(state => state.stepGoal);
  const setSteps = useHealthStore(state => state.setSteps);
  const checkAndHandleDayRollover = useHealthStore(
    state => state.checkAndHandleDayRollover,
  );
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  // Only promote the store value when the new reading is STRICTLY GREATER or
  // when it comes from an authoritative source (Health Connect). This prevents
  // the "0 → 432 → 0" jumps caused by mixing sensor resets with stale reads.
  const applyStepUpdate = useCallback(
    (next: number, source: StepSourceName) => {
      const current = useHealthStore.getState().steps;
      const today = getTodayKey();

      if (next === current) {
        return;
      }

      // Health Connect is authoritative — trust it even if it's lower
      // (e.g. device cleared a session, or the user is on a new day).
      if (source === 'health_connect') {
        setSteps(next, today);
        return;
      }

      // Sensor / cache fallback: monotonic within a day to avoid the step-jump
      // bug where the sensor briefly reports a stale low value and overwrites
      // the dashboard with a regression.
      if (next > current) {
        setSteps(next, today);
      }
    },
    [setSteps],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    checkAndHandleDayRollover();

    let mounted = true;
    let stopSubscription: (() => void) | null = null;
    let refreshInterval: ReturnType<typeof setInterval> | null = null;

    const bootstrap = async () => {
      const runtimePermission = await requestPermissions();
      if (!mounted) {
        return;
      }
      setHasPermission(runtimePermission);

      // Best-effort Health Connect access request (Android 14+). If declined
      // we fall through to sensor-only mode — app still works.
      await requestHealthConnectAccess().catch(() => false);

      // Keep the native foreground service running so notification + background
      // tracking survive app close / device reboot.
      await startBackgroundStepTracking().catch(() => false);

      const initial = await readTodaySteps();
      if (mounted && initial.steps >= 0) {
        applyStepUpdate(initial.steps, initial.source);
      }

      stopSubscription = subscribeToSteps(({ steps: nextSteps, source }) => {
        if (!mounted) {
          return;
        }
        applyStepUpdate(nextSteps, source);
      });

      refreshInterval = setInterval(() => {
        refreshStepsNow()
          .then(({ steps: latest, source }) => applyStepUpdate(latest, source))
          .catch(() => {});
      }, FOREGROUND_REFRESH_MS);
    };

    bootstrap().catch(() => {
      setHasPermission(false);
    });

    return () => {
      mounted = false;
      stopSubscription?.();
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [applyStepUpdate, checkAndHandleDayRollover, enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        refreshStepsNow()
          .then(({ steps: latest, source }) => applyStepUpdate(latest, source))
          .catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [applyStepUpdate, enabled]);

  const progress = calculateProgress(steps, goal);
  const remaining = Math.max(0, goal - steps);
  const isGoalMet = steps >= goal;
  const calories = useMemo(() => Math.round(steps * 0.04), [steps]);
  const distanceKm = useMemo(() => Number((steps * 0.0008).toFixed(2)), [steps]);

  const refreshSteps = useCallback(async () => {
    const { steps: latest, source } = await refreshStepsNow();
    applyStepUpdate(latest, source);
  }, [applyStepUpdate]);

  return {
    steps,
    goal,
    progress,
    remaining,
    isGoalMet,
    calories,
    distanceKm,
    hasPermission,
    requestPermissions,
    refreshSteps,
  } as const;
}
