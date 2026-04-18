export const CALORIES_PER_STEP = 0.04;
export const KM_PER_STEP = 0.0008;
export const MINUTES_PER_STEP = 0.032;

export const getCaloriesFromSteps = (steps: number) =>
  Math.round(steps * CALORIES_PER_STEP);

export const getDistanceFromSteps = (steps: number) =>
  Number((steps * KM_PER_STEP).toFixed(1));

export const getActiveMinutesFromSteps = (steps: number) =>
  Math.round(steps * MINUTES_PER_STEP);

export const toPercent = (value: number, goal: number) => {
  if (!goal) {
    return 0;
  }

  return Math.max(0, Math.min(100, (value / goal) * 100));
};
