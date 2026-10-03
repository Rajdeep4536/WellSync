/**
 * Regression: cancelling nudges (toggle off/on, a failed permission read,
 * logout + login) must not wipe today's delivered history, or the next sync
 * could exceed 2 nudges a day or the 3 h gap.
 */

const mockStore: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => (k in mockStore ? mockStore[k] : null),
    setItem: async (k: string, v: string) => {
      mockStore[k] = v;
    },
    removeItem: async (k: string) => {
      delete mockStore[k];
    },
  },
}));

type MockTrigger = {
  notification: { id: string };
  trigger: { type: number; timestamp: number; repeatFrequency?: number };
};
const mockTriggers = new Map<string, MockTrigger>();
const mockSettings = { rejectNext: 0 };

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  AlarmType: { SET_AND_ALLOW_WHILE_IDLE: 1 },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  AndroidVisibility: { PUBLIC: 1 },
  AuthorizationStatus: { AUTHORIZED: 1, DENIED: 0 },
  RepeatFrequency: { DAILY: 1 },
  TriggerType: { TIMESTAMP: 0 },
  default: {
    getNotificationSettings: async () => {
      if (mockSettings.rejectNext > 0) {
        mockSettings.rejectNext -= 1;
        throw new Error('transient');
      }
      return { authorizationStatus: 1 };
    },
    isChannelBlocked: async () => false,
    createChannel: async () => 'channel',
    getTriggerNotificationIds: async () => [...mockTriggers.keys()],
    getTriggerNotifications: async () => [...mockTriggers.values()],
    cancelTriggerNotifications: async (ids: string[]) => {
      ids.forEach(i => mockTriggers.delete(i));
    },
    createTriggerNotification: async (
      n: MockTrigger['notification'],
      t: MockTrigger['trigger'],
    ) => {
      mockTriggers.set(n.id, { notification: n, trigger: t });
    },
  },
}));

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));

import * as svc from '../nudgeService';

const MIN = 60_000;
const at = (y: number, mo: number, d: number, h = 0, m = 0) =>
  new Date(y, mo - 1, d, h, m).getTime();

let now = 0;
let fired: number[] = [];

const reset = () => {
  mockTriggers.clear();
  for (const k of Object.keys(mockStore)) delete mockStore[k];
  mockSettings.rejectNext = 0;
  fired = [];
};

/** Fires every nudge trigger due up to `t`, then advances the clock. */
const deliverUntil = (t: number) => {
  for (const [id, v] of [...mockTriggers]) {
    if (id.startsWith('nudge-') && v.trigger.timestamp <= t) {
      fired.push(v.trigger.timestamp);
      mockTriggers.delete(id);
    }
  }
  now = t;
};

const assertDay = () => {
  const day = fired
    .filter(t => new Date(t).getDate() === 5)
    .sort((a, b) => a - b);
  expect(day.length).toBeLessThanOrEqual(2);
  for (let i = 1; i < day.length; i += 1) {
    expect(day[i]! - day[i - 1]!).toBeGreaterThanOrEqual(180 * MIN);
  }
};

beforeEach(() => {
  jest.spyOn(Date, 'now').mockImplementation(() => now);
});
afterEach(() => {
  jest.restoreAllMocks();
});

const TRIALS = 40;
const input = { uid: 'u1', stepGoalMetToday: false };

describe('nudgeService keeps delivered history across cancels', () => {
  it('toggle off and on mid-day', async () => {
    for (let trial = 0; trial < TRIALS; trial += 1) {
      reset();
      now = at(2026, 10, 5, 8, 0);
      await svc.syncFunNudges(input);
      deliverUntil(at(2026, 10, 5, 13, 0));
      await svc.setNudgesEnabled(false);
      await svc.setNudgesEnabled(true);
      deliverUntil(at(2026, 10, 5, 23, 0));
      assertDay();
    }
  });

  it('getNotificationSettings rejects once mid-day', async () => {
    for (let trial = 0; trial < TRIALS; trial += 1) {
      reset();
      now = at(2026, 10, 5, 8, 0);
      await svc.syncFunNudges(input);
      deliverUntil(at(2026, 10, 5, 13, 0));
      mockSettings.rejectNext = 1;
      await svc.syncFunNudges(input); // cancels: permission read failed
      await svc.syncFunNudges(input); // re-plans
      deliverUntil(at(2026, 10, 5, 23, 0));
      assertDay();
    }
  });

  it('logout and login (same or different account) on the same day', async () => {
    for (const nextUid of ['u1', 'u2']) {
      for (let trial = 0; trial < TRIALS; trial += 1) {
        reset();
        now = at(2026, 10, 5, 8, 0);
        await svc.syncFunNudges(input);
        deliverUntil(at(2026, 10, 5, 13, 0));
        await svc.resetFunNudges();
        await svc.syncFunNudges({ uid: nextUid, stepGoalMetToday: false });
        deliverUntil(at(2026, 10, 5, 23, 0));
        assertDay();
      }
    }
  });

  it('cancel leaves no scheduled nudge but keeps the delivered ones in state', async () => {
    reset();
    now = at(2026, 10, 5, 8, 0);
    await svc.syncFunNudges(input);
    deliverUntil(at(2026, 10, 5, 23, 0));
    const deliveredToday = fired.length;
    await svc.cancelFunNudges();
    expect([...mockTriggers.keys()].filter(k => k.startsWith('nudge-'))).toEqual(
      [],
    );
    const state = JSON.parse(mockStore['vt:nudges:state:v1'] ?? '{}');
    expect(state.plan).toHaveLength(deliveredToday);
  });
});

describe('nudgeService with water reminders on', () => {
  it('does not squeeze nudges between hourly water reminders', async () => {
    reset();
    now = at(2026, 10, 5, 7, 0);
    for (let h = 8; h <= 22; h += 1) {
      const id = `water-reminder-${String(h).padStart(2, '0')}00`;
      mockTriggers.set(id, {
        notification: { id },
        trigger: {
          type: 0,
          timestamp: at(2026, 10, 5, h, 0),
          repeatFrequency: 1,
        },
      });
    }
    await svc.syncFunNudges(input);
    const nudges = [...mockTriggers.values()].filter(v =>
      v.notification.id.startsWith('nudge-'),
    );
    // Every slot is within 3h of a water reminder, so no nudges are planned.
    expect(nudges).toHaveLength(0);
  });
});
