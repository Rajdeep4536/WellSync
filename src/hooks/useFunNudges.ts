import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { resetFunNudges, syncFunNudges } from '../services/nudgeService';
import { useHealthStore } from '../store/useHealthStore';

/** Lets water restore and daily-reminder scheduling land before we plan. */
const START_DELAY_MS = 4000;

/**
 * Call once at the app root. Keeps the "Fun nudges" rolling plan fresh on
 * sign-in, every time the app comes to the foreground, and when today's step
 * goal flips to met (drops today's walk nudge). Cancels when signed out.
 */
export function useFunNudges(): void {
  const { isAuthReady, user, requiresEmailVerification } = useAuth();
  const uid = user && !requiresEmailVerification ? user.uid : null;
  const goalMet = useHealthStore(
    state => state.stepGoal > 0 && state.steps >= state.stepGoal,
  );

  useEffect(() => {
    if (!uid) {
      // Wait for auth to resolve so a cold start does not wipe the saved plan.
      if (!isAuthReady) return;
      resetFunNudges().catch(() => {});
      return;
    }
    const run = () => {
      syncFunNudges({ uid, stepGoalMetToday: goalMet }).catch(() => {});
    };
    const timer = setTimeout(run, START_DELAY_MS);
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') run();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [isAuthReady, uid, goalMet]);
}
