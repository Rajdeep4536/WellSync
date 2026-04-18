import { useEffect } from 'react';

import { useHealthStore } from '../store/useHealthStore';

/**
 * Call once at the app root.
 *
 * On every mount it compares the stored `lastResetDate` to today:
 *  - Same day  → just ensures today's entry exists (idempotent).
 *  - New day   → calls `resetDaily` which archives the prior day's data and
 *                creates a fresh entry for today. History is never deleted.
 */
export function useDailyReset(): void {
  const checkAndHandleDayRollover = useHealthStore(
    state => state.checkAndHandleDayRollover,
  );

  useEffect(() => {
    checkAndHandleDayRollover();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
