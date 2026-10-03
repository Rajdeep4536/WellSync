import {
  clampStepLength,
  DEFAULT_STEP_LENGTH_M,
  estimateStepLengthFromHeight,
  getDistanceFromSteps,
  MAX_STEP_LENGTH_M,
  MIN_STEP_LENGTH_M,
} from '../health';

describe('getDistanceFromSteps', () => {
  it('uses steps x step length / 1000', () => {
    expect(getDistanceFromSteps(10000, 0.75)).toBe(7.5);
    expect(getDistanceFromSteps(1000, 0.7)).toBe(0.7);
  });

  it('reports the user case correctly once calibrated (11,250 steps @ 0.62 m = 7.0 km)', () => {
    expect(getDistanceFromSteps(11250, 0.62)).toBe(7);
  });

  it('defaults to 0.70 m when no step length is given', () => {
    expect(DEFAULT_STEP_LENGTH_M).toBe(0.7);
    expect(getDistanceFromSteps(10000)).toBe(7);
    expect(getDistanceFromSteps(11250)).toBe(7.9);
  });

  it('clamps out-of-range and invalid step lengths', () => {
    expect(getDistanceFromSteps(10000, 5)).toBe(12);
    expect(getDistanceFromSteps(10000, 0.1)).toBe(4);
    expect(getDistanceFromSteps(10000, NaN)).toBe(7);
  });

  it('treats invalid / negative step counts as 0', () => {
    expect(getDistanceFromSteps(0, 0.7)).toBe(0);
    expect(getDistanceFromSteps(-50, 0.7)).toBe(0);
    expect(getDistanceFromSteps(NaN, 0.7)).toBe(0);
  });

  it('supports custom decimals', () => {
    expect(getDistanceFromSteps(1234, 0.7, 2)).toBe(0.86);
  });
});

describe('clampStepLength', () => {
  it('keeps values in range and rounds to cm', () => {
    expect(clampStepLength(0.666)).toBe(0.67);
    expect(clampStepLength(MIN_STEP_LENGTH_M - 1)).toBe(MIN_STEP_LENGTH_M);
    expect(clampStepLength(MAX_STEP_LENGTH_M + 1)).toBe(MAX_STEP_LENGTH_M);
  });

  it('falls back to default for non-numbers', () => {
    expect(clampStepLength(undefined)).toBe(DEFAULT_STEP_LENGTH_M);
    expect(clampStepLength('0.6')).toBe(DEFAULT_STEP_LENGTH_M);
    expect(clampStepLength(Infinity)).toBe(DEFAULT_STEP_LENGTH_M);
  });
});

describe('estimateStepLengthFromHeight', () => {
  it('estimates ~0.415 x height', () => {
    expect(estimateStepLengthFromHeight(150)).toBe(0.62);
    expect(estimateStepLengthFromHeight(170, 'male')).toBe(0.71);
    expect(estimateStepLengthFromHeight(162, 'female')).toBe(0.67);
  });
});
