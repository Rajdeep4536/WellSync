import { DEFAULT_PREFERENCES, withPreferenceDefaults } from '../types';

describe('withPreferenceDefaults', () => {
  it('fills stepLengthM for a persisted v2 preferences object without it', () => {
    const legacy = { targetWeight: 65, showStreak: false, reminderEnabled: true, reminderTime: '07:30' };
    expect(withPreferenceDefaults(legacy as any)).toEqual({ ...legacy, stepLengthM: 0.7 });
  });

  it('keeps a stored step length', () => {
    expect(withPreferenceDefaults({ stepLengthM: 0.62 }).stepLengthM).toBe(0.62);
  });

  it('returns defaults for missing input', () => {
    expect(withPreferenceDefaults(undefined)).toEqual(DEFAULT_PREFERENCES);
  });
});
