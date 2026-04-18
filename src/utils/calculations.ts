import { getLastNDaysKeys } from './date';

export type AnalyticsPoint = {
  date: string;
  steps: number;
  water: number;
};

export const calculateProgress = (value: number, goal: number): number => {
  if (goal <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (value / goal) * 100));
};

export const calculateHealthScore = (
  steps: number,
  stepGoal: number,
  water: number,
  waterGoal: number,
): number => {
  const stepsScore = calculateProgress(steps, stepGoal);
  const waterScore = calculateProgress(water, waterGoal);
  return Math.round(stepsScore * 0.6 + waterScore * 0.4);
};

export const buildLast7DaysData = (
  stepsHistory: Record<string, number>,
  waterHistory: Record<string, number>,
): AnalyticsPoint[] =>
  getLastNDaysKeys(7).map(date => ({
    date,
    steps: stepsHistory[date] ?? 0,
    water: waterHistory[date] ?? 0,
  }));

export const calculateAverageSteps = (data: AnalyticsPoint[]): number => {
  if (data.length === 0) {
    return 0;
  }
  const total = data.reduce((sum, item) => sum + item.steps, 0);
  return Math.round(total / data.length);
};

export const calculateTotalWater = (data: AnalyticsPoint[]): number =>
  data.reduce((sum, item) => sum + item.water, 0);
