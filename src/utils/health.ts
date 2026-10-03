export const CALORIES_PER_STEP = 0.04;
export const MINUTES_PER_STEP = 0.032;

export const getCaloriesFromSteps = (steps: number) =>
  Math.round(steps * CALORIES_PER_STEP);

/**
 * Walking step length (one step, heel to the other heel) in metres.
 *
 * Default 0.70 m sits between the typical adult female (~0.67 m) and male
 * (~0.73 m) walking step length, so most adults are within ~10% before they
 * calibrate. The previous fixed 0.80 m is a brisk/tall-male step length and
 * over-counted distance by 15-30% for many users.
 */
export const DEFAULT_STEP_LENGTH_M = 0.7;
export const MIN_STEP_LENGTH_M = 0.4;
export const MAX_STEP_LENGTH_M = 1.2;

/** Clamp to the valid range, round to cm; non-finite input -> default. */
export const clampStepLength = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_STEP_LENGTH_M;
  }
  const clamped = Math.max(MIN_STEP_LENGTH_M, Math.min(MAX_STEP_LENGTH_M, value));
  return Math.round(clamped * 100) / 100;
};

/** distance (km) = steps x step length (m) / 1000, rounded to `decimals`. */
export const getDistanceFromSteps = (
  steps: number,
  stepLengthM: number = DEFAULT_STEP_LENGTH_M,
  decimals = 1,
) => {
  const safeSteps = Number.isFinite(steps) && steps > 0 ? steps : 0;
  return Number(((safeSteps * clampStepLength(stepLengthM)) / 1000).toFixed(decimals));
};

/** Rough step length from height: ~0.415 x height (men), ~0.413 (women). */
export const estimateStepLengthFromHeight = (
  heightCm: number,
  sex?: 'male' | 'female',
) => {
  const factor = sex === 'male' ? 0.415 : sex === 'female' ? 0.413 : 0.414;
  return clampStepLength((heightCm * factor) / 100);
};

export const getActiveMinutesFromSteps = (steps: number) =>
  Math.round(steps * MINUTES_PER_STEP);

export const toPercent = (value: number, goal: number) => {
  if (!goal) {
    return 0;
  }

  return Math.max(0, Math.min(100, (value / goal) * 100));
};
