import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useHealthStore } from '../store/useHealthStore';
import { AnalyticsPoint, buildLast7DaysData, calculateHealthScore } from '../utils/calculations';
import { getLastNDaysKeys } from '../utils/date';
import {
  DEFAULT_STEP_LENGTH_M,
  getActiveMinutesFromSteps,
  getCaloriesFromSteps,
  getDistanceFromSteps,
} from '../utils/health';

export const useDashboardData = () => {
  const {
    steps,
    water,
    stepGoal,
    waterGoal,
    stepsHistory,
    waterHistory,
    waterEntriesByDate,
    addWater,
    lastCloudSyncAt,
    stepLengthM,
  } = useHealthStore(
    useShallow(state => ({
      steps: state.steps,
      water: state.water,
      stepGoal: state.stepGoal,
      waterGoal: state.waterGoal,
      stepsHistory: state.stepsHistory,
      waterHistory: state.waterHistory,
      waterEntriesByDate: state.waterEntriesByDate,
      addWater: state.addWater,
      lastCloudSyncAt: state.lastCloudSyncAt,
      stepLengthM: state.preferences.stepLengthM ?? DEFAULT_STEP_LENGTH_M,
    })),
  );

  const weeklyEntries = useMemo(
    () => buildLast7DaysData(stepsHistory, waterHistory),
    [stepsHistory, waterHistory],
  );

  const score = useMemo(
    () => calculateHealthScore(steps, stepGoal, water, waterGoal),
    [steps, stepGoal, water, waterGoal],
  );

  const suggestion = useMemo(() => {
    if (steps < stepGoal) {
      return `Walk ${stepGoal - steps} more steps to reach today's goal.`;
    }
    if (water < waterGoal) {
      return `Drink ${waterGoal - water}ml more water for full hydration.`;
    }
    return 'Great consistency today. Keep the momentum going.';
  }, [steps, stepGoal, water, waterGoal]);

  const streak = useMemo(() => {
    let count = 0;

    for (const key of getLastNDaysKeys(7).slice().reverse()) {
      const isComplete =
        (stepsHistory[key] ?? 0) >= stepGoal * 0.75 &&
        (waterHistory[key] ?? 0) >= waterGoal * 0.7;
      if (!isComplete) {
        break;
      }
      count += 1;
    }

    return count;
  }, [stepsHistory, waterHistory, stepGoal, waterGoal]);

  const todayWaterEntries = waterEntriesByDate[dayjs().format('YYYY-MM-DD')] ?? [];

  return {
    steps,
    water,
    stepGoal,
    waterGoal,
    addWater,
    weeklyEntries,
    score,
    suggestion,
    streak,
    lastCloudSyncAt,
    todayWaterEntries,
    calories: getCaloriesFromSteps(steps),
    distanceKm: getDistanceFromSteps(steps, stepLengthM),
    activeMinutes: getActiveMinutesFromSteps(steps),
  };
};

/** User's step length (m) with a migration-safe fallback. */
export const useStepLength = () =>
  useHealthStore(state => state.preferences.stepLengthM ?? DEFAULT_STEP_LENGTH_M);

export const buildAnalyticsSeries = (
  entries: AnalyticsPoint[],
  metric: 'steps' | 'calories' | 'distance' | 'time',
  stepLengthM: number = DEFAULT_STEP_LENGTH_M,
) =>
  entries.map(entry => {
    switch (metric) {
      case 'calories':
        return getCaloriesFromSteps(entry.steps);
      case 'distance':
        return getDistanceFromSteps(entry.steps, stepLengthM);
      case 'time':
        return getActiveMinutesFromSteps(entry.steps);
      case 'steps':
      default:
        return entry.steps;
    }
  });

export const buildRangeEntries = (
  entries: AnalyticsPoint[],
  range: 'day' | 'week' | 'month' | 'year',
) => {
  const today = dayjs();

  if (range === 'day' || range === 'week') {
    return entries.slice(-7);
  }

  if (range === 'month') {
    return entries.map((entry, index) => ({
      ...entry,
      date: today.subtract(entries.length - 1 - index, 'day').format('MMM D'),
    }));
  }

  return entries.map((entry, index) => ({
    ...entry,
    date: today.subtract(entries.length - 1 - index, 'week').format('MMM'),
  }));
};
