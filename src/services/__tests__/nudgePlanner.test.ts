import {
  HYDRATION_MESSAGES,
  NUDGE_MESSAGE_POOLS,
  WAKE_MESSAGES,
  WALK_MESSAGES,
} from '../nudgeMessages';
import {
  DEFAULT_NUDGE_CONFIG,
  planNudges,
  toDayKey,
  type BusyTrigger,
  type NudgeCategory,
  type PlanInput,
  type PlannedNudge,
} from '../nudgePlanner';

// --- helpers -----------------------------------------------------------------

const MIN = 60_000;
const GAP = DEFAULT_NUDGE_CONFIG.minGapMin * MIN;

/** Deterministic RNG. */
/* eslint-disable no-bitwise -- seeded PRNG */
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/* eslint-enable no-bitwise */

/** Local wall-clock time; works in any TZ. Month is 1-based for readability. */
const at = (y: number, mo: number, d: number, h = 0, m = 0) =>
  new Date(y, mo - 1, d, h, m).getTime();

const NOW = at(2026, 10, 5, 7, 0); // Monday 07:00 local

const emptyRecent = () => ({ hydration: [], walk: [], wake: [] });

const run = (over: Partial<PlanInput> = {}, seed = 1) =>
  planNudges({
    now: NOW,
    rng: mulberry32(seed),
    busy: [],
    skipCategories: [],
    stepGoalMetToday: false,
    previousPlan: [],
    recentMessageIds: emptyRecent(),
    ...over,
  });

const minuteOf = (ts: number) => {
  const d = new Date(ts);
  return d.getHours() * 60 + d.getMinutes();
};

const daily = (h: number, m = 0, dayOffset = 0): BusyTrigger => ({
  timestamp: at(2026, 10, 5 + dayOffset, h, m),
  repeatDaily: true,
});

/** Expected busy times for daily triggers across the horizon (+/- 1 day). */
const busyTimes = (busy: BusyTrigger[], now: number) => {
  const out: number[] = [];
  const base = new Date(now);
  for (const b of busy) {
    if (!b.repeatDaily) {
      out.push(b.timestamp);
      continue;
    }
    const bm = new Date(b.timestamp);
    for (let o = -1; o <= 4; o += 1) {
      out.push(
        new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate() + o,
          bm.getHours(),
          bm.getMinutes(),
        ).getTime(),
      );
    }
  }
  return out;
};

/** Every invariant that must hold for any plan. */
const assertInvariants = (
  plan: PlannedNudge[],
  input: {
    now: number;
    busy?: BusyTrigger[];
    skip?: NudgeCategory[];
    goalMet?: boolean;
  },
) => {
  const sorted = [...plan].sort((a, b) => a.timestamp - b.timestamp);
  const future = sorted.filter(p => p.timestamp > input.now);
  const ids = new Set<string>();
  const perDay: Record<string, number> = {};
  const todayKey = toDayKey(input.now);

  for (const p of sorted) {
    expect(p.id).toMatch(/^nudge-\d{4}-\d{2}-\d{2}-[01]$/);
    expect(ids.has(p.id)).toBe(false);
    ids.add(p.id);
    expect(p.id).toBe(`nudge-${p.dayKey}-${p.index}`);
    expect(toDayKey(p.timestamp)).toBe(p.dayKey);
    perDay[p.dayKey] = (perDay[p.dayKey] ?? 0) + 1;
  }
  Object.values(perDay).forEach(n => expect(n).toBeLessThanOrEqual(2));

  for (const p of future) {
    const m = minuteOf(p.timestamp);
    expect(m).toBeGreaterThanOrEqual(9 * 60);
    expect(m).toBeLessThanOrEqual(DEFAULT_NUDGE_CONFIG.latestFireMin);
    expect(m % 5).toBe(0);
    const [ws, we] = DEFAULT_NUDGE_CONFIG.windows[p.category];
    expect(m).toBeGreaterThanOrEqual(ws);
    expect(m).toBeLessThanOrEqual(we);
    expect(input.skip ?? []).not.toContain(p.category);
    if (input.goalMet && p.dayKey === todayKey)
      expect(p.category).not.toBe('walk');
    for (const b of busyTimes(input.busy ?? [], input.now)) {
      expect(Math.abs(b - p.timestamp)).toBeGreaterThanOrEqual(GAP);
    }
  }

  for (let i = 1; i < sorted.length; i += 1) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    expect(b.timestamp - a.timestamp).toBeGreaterThanOrEqual(GAP);
    if (a.dayKey === b.dayKey) expect(b.category).not.toBe(a.category);
    if (b.category === 'wake') expect(a.dayKey).not.toBe(b.dayKey);
  }
};

// --- tests -------------------------------------------------------------------

describe('message pools', () => {
  it.each([
    ['hydration', HYDRATION_MESSAGES],
    ['walk', WALK_MESSAGES],
    ['wake', WAKE_MESSAGES],
  ])('%s has enough short, unique messages', (_name, messages) => {
    expect(messages.length).toBeGreaterThanOrEqual(15);
    expect(new Set(messages.map(m => m.id)).size).toBe(messages.length);
    for (const m of messages) {
      expect(m.title.length).toBeLessThanOrEqual(40);
      expect(m.body.length).toBeLessThanOrEqual(110);
      expect(m.title.trim()).not.toBe('');
      expect(m.body.trim()).not.toBe('');
    }
  });
});

describe('planNudges basics', () => {
  it('plans up to 2 nudges per day over a 3-day horizon', () => {
    const { plan } = run();
    const days = new Set(plan.map(p => p.dayKey));
    expect(days).toEqual(new Set(['2026-10-05', '2026-10-06', '2026-10-07']));
    expect(plan).toHaveLength(6);
    assertInvariants(plan, { now: NOW });
  });

  it('holds every invariant across many seeds and start times', () => {
    const starts = [
      at(2026, 10, 5, 0, 5),
      at(2026, 10, 5, 8, 59),
      at(2026, 10, 5, 9, 50),
      at(2026, 10, 5, 13, 17),
      at(2026, 10, 5, 18, 0),
      at(2026, 10, 5, 23, 55),
    ];
    for (const now of starts) {
      for (let seed = 1; seed <= 40; seed += 1) {
        const { plan } = run({ now, rng: mulberry32(seed) });
        assertInvariants(plan, { now });
        for (const p of plan) {
          expect(p.timestamp).toBeGreaterThanOrEqual(now + 15 * MIN);
        }
      }
    }
  });

  it('is deterministic for the same seed and inputs', () => {
    expect(run({}, 42)).toEqual(run({}, 42));
  });

  it('varies with the seed', () => {
    const a = JSON.stringify(run({}, 1).plan);
    const differs = [2, 3, 4, 5].some(
      s => JSON.stringify(run({}, s).plan) !== a,
    );
    expect(differs).toBe(true);
  });

  it('plans nothing today when it is 20:20 (past the 20:00 cut-off), but fills later days', () => {
    const now = at(2026, 10, 5, 20, 20);
    const { plan } = run({ now });
    expect(plan.filter(p => p.dayKey === '2026-10-05')).toHaveLength(0);
    expect(plan.filter(p => p.dayKey === '2026-10-06')).toHaveLength(2);
    expect(plan.filter(p => p.dayKey === '2026-10-07')).toHaveLength(2);
    assertInvariants(plan, { now });
  });

  it('never schedules sooner than 15 minutes from now', () => {
    const now = at(2026, 10, 5, 10, 22);
    for (let seed = 1; seed <= 30; seed += 1) {
      const { plan } = run({ now, rng: mulberry32(seed) });
      plan.forEach(p =>
        expect(p.timestamp).toBeGreaterThanOrEqual(now + 15 * MIN),
      );
    }
  });

  it('only uses wake as the first nudge of a day, inside 09:00-10:30', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const { plan } = run({ rng: mulberry32(seed) });
      for (const p of plan.filter(x => x.category === 'wake')) {
        const m = minuteOf(p.timestamp);
        expect(m).toBeGreaterThanOrEqual(540);
        expect(m).toBeLessThanOrEqual(630);
        const sameDayEarlier = plan.filter(
          x => x.dayKey === p.dayKey && x.timestamp < p.timestamp,
        );
        expect(sameDayEarlier).toHaveLength(0);
      }
    }
  });
});

describe('gaps vs other notifications', () => {
  it('keeps 3h away from a one-off trigger and from daily repeats on every day', () => {
    const busy = [
      daily(14, 0),
      { timestamp: at(2026, 10, 6, 11, 0), repeatDaily: false },
    ];
    for (let seed = 1; seed <= 40; seed += 1) {
      const { plan } = run({ busy, rng: mulberry32(seed) });
      assertInvariants(plan, { now: NOW, busy });
    }
  });

  it('expands a daily trigger whose next fire is tomorrow onto today too', () => {
    // Next fire is tomorrow 12:00, but it also fires at 12:00 today.
    const busy = [daily(12, 0, 1)];
    for (let seed = 1; seed <= 30; seed += 1) {
      const { plan } = run({ busy, rng: mulberry32(seed) });
      for (const p of plan) {
        const m = minuteOf(p.timestamp);
        expect(m <= 9 * 60 || m >= 15 * 60).toBe(true);
      }
    }
  });

  it('with a 09:00 daily reminder nothing lands before 12:00 (no wake nudges)', () => {
    const busy = [daily(9, 0)];
    for (let seed = 1; seed <= 30; seed += 1) {
      const { plan } = run({ busy, rng: mulberry32(seed) });
      expect(plan.length).toBeGreaterThan(0);
      for (const p of plan) {
        expect(minuteOf(p.timestamp)).toBeGreaterThanOrEqual(12 * 60);
        expect(p.category).not.toBe('wake');
      }
      assertInvariants(plan, { now: NOW, busy });
    }
  });

  it('respects the 21:00 daily summary (nothing after 18:00)', () => {
    const busy = [daily(21, 0)];
    const { plan } = run({ busy });
    plan.forEach(p =>
      expect(minuteOf(p.timestamp)).toBeLessThanOrEqual(18 * 60),
    );
    assertInvariants(plan, { now: NOW, busy });
  });

  it('frequent water reminders keep the full 3h gap (no pile-up of notifications)', () => {
    const water: BusyTrigger[] = [];
    for (let h = 8; h <= 22; h += 1) water.push(daily(h, 0));
    for (let seed = 1; seed <= 20; seed += 1) {
      const { plan } = run({
        busy: water,
        skipCategories: ['hydration'],
        rng: mulberry32(seed),
      });
      expect(plan).toHaveLength(0);
    }
  });

  it('nudges fit around sparse water reminders with the full 3h gap', () => {
    // Water every 4h: 08:00, 12:00, 16:00, 20:00.
    const busy: BusyTrigger[] = [8, 12, 16, 20].map(h => daily(h, 0));
    for (let seed = 1; seed <= 20; seed += 1) {
      const { plan } = run({ busy, skipCategories: ['hydration'], rng: mulberry32(seed) });
      assertInvariants(plan, { now: NOW, busy });
    }
  });

  it('plans nothing when hourly triggers with the default 3h gap cover 08:00-22:00', () => {
    const busy: BusyTrigger[] = [];
    for (let h = 8; h <= 22; h += 1) busy.push(daily(h, 0));
    expect(run({ busy, skipCategories: ['hydration'] }).plan).toEqual([]);
  });

  it('a short custom water window leaves room outside it', () => {
    // Water every 30 min from 08:00 to 10:00 -> nudges only from 13:00.
    const busy: BusyTrigger[] = [];
    for (let m = 8 * 60; m <= 10 * 60; m += 30)
      busy.push(daily(Math.floor(m / 60), m % 60));
    const { plan } = run({ busy, skipCategories: ['hydration'] });
    expect(plan.length).toBeGreaterThan(0);
    plan.forEach(p => {
      expect(minuteOf(p.timestamp)).toBeGreaterThanOrEqual(13 * 60);
      expect(p.category).toBe('walk');
    });
    // Only walk fits and a category never repeats within a day: one per day.
    expect(plan).toHaveLength(3);
    assertInvariants(plan, { now: NOW, busy, skip: ['hydration'] });
  });
});

describe('skip rules', () => {
  it('never plans hydration while water reminders are on', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const { plan } = run({
        skipCategories: ['hydration'],
        rng: mulberry32(seed),
      });
      assertInvariants(plan, { now: NOW, skip: ['hydration'] });
      expect(plan.some(p => p.category === 'hydration')).toBe(false);
    }
  });

  it('drops walk today when the step goal is met, but keeps walks on later days', () => {
    let laterWalks = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const { plan } = run({ stepGoalMetToday: true, rng: mulberry32(seed) });
      assertInvariants(plan, { now: NOW, goalMet: true });
      expect(
        plan.some(p => p.dayKey === '2026-10-05' && p.category === 'walk'),
      ).toBe(false);
      laterWalks += plan.filter(
        p => p.dayKey !== '2026-10-05' && p.category === 'walk',
      ).length;
    }
    expect(laterWalks).toBeGreaterThan(0);
  });

  it('plans nothing when every category is skipped', () => {
    expect(run({ skipCategories: ['hydration', 'walk', 'wake'] }).plan).toEqual(
      [],
    );
  });
});

describe('category alternation', () => {
  it('never repeats a category back-to-back (across midnight when avoidable)', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const { plan } = run({ rng: mulberry32(seed) });
      const sorted = [...plan].sort((a, b) => a.timestamp - b.timestamp);
      for (let i = 1; i < sorted.length; i += 1) {
        expect(sorted[i]!.category).not.toBe(sorted[i - 1]!.category);
      }
    }
  });

  it("respects the category of yesterday's last delivered nudge", () => {
    const now = at(2026, 10, 6, 8, 0);
    const yesterday: PlannedNudge = {
      id: 'nudge-2026-10-05-1',
      dayKey: '2026-10-05',
      index: 1,
      category: 'walk',
      messageId: 'w01',
      title: 't',
      body: 'b',
      timestamp: at(2026, 10, 5, 19, 0),
    };
    for (let seed = 1; seed <= 40; seed += 1) {
      const { plan } = run({
        now,
        previousPlan: [yesterday],
        skipCategories: ['wake'],
        rng: mulberry32(seed),
      });
      const first = plan
        .filter(p => p.timestamp > now)
        .sort((a, b) => a.timestamp - b.timestamp)[0]!;
      expect(first.category).toBe('hydration');
    }
  });
});

describe('daily cap with already-delivered nudges', () => {
  const fired = (
    h: number,
    index: number,
    category: NudgeCategory,
  ): PlannedNudge => ({
    id: `nudge-2026-10-05-${index}`,
    dayKey: '2026-10-05',
    index,
    category,
    messageId:
      category === 'wake' ? 'm01' : category === 'walk' ? 'w01' : 'h01',
    title: 't',
    body: 'b',
    timestamp: at(2026, 10, 5, h, 0),
  });

  it('does not add more today after two already fired', () => {
    const now = at(2026, 10, 5, 15, 0);
    const previousPlan = [fired(9, 0, 'wake'), fired(12, 1, 'hydration')];
    const { plan } = run({ now, previousPlan });
    expect(plan.filter(p => p.dayKey === '2026-10-05')).toHaveLength(2);
    assertInvariants(plan, { now });
  });

  it('adds at most one more today after one fired, with a fresh index and 3h gap', () => {
    const now = at(2026, 10, 5, 10, 0);
    const previousPlan = [fired(9, 0, 'wake')];
    for (let seed = 1; seed <= 30; seed += 1) {
      const { plan } = run({ now, previousPlan, rng: mulberry32(seed) });
      const today = plan.filter(p => p.dayKey === '2026-10-05');
      expect(today).toHaveLength(2);
      const added = today.find(p => p.timestamp > now)!;
      expect(added.index).toBe(1);
      expect(added.timestamp - at(2026, 10, 5, 9, 0)).toBeGreaterThanOrEqual(
        GAP,
      );
      assertInvariants(plan, { now });
    }
  });
});

describe('keeping the previous plan stable', () => {
  it('re-planning with the previous plan keeps future times and messages unchanged', () => {
    const first = run({}, 7);
    const later = NOW + 30 * MIN;
    const second = run(
      {
        now: later,
        previousPlan: first.plan,
        recentMessageIds: first.recentMessageIds,
      },
      99,
    );
    const futureFirst = first.plan.filter(p => p.timestamp > later + MIN);
    for (const p of futureFirst) {
      expect(second.plan).toContainEqual(p);
    }
  });

  it('replaces a kept nudge that now collides with a new busy trigger', () => {
    const first = run({}, 3);
    const victim = first.plan.find(p => p.dayKey === '2026-10-06')!;
    const busy: BusyTrigger[] = [
      { timestamp: victim.timestamp + 30 * MIN, repeatDaily: false },
    ];
    const second = run({ previousPlan: first.plan, busy }, 5);
    expect(second.plan).not.toContainEqual(victim);
    assertInvariants(second.plan, { now: NOW, busy });
  });

  it('drops kept hydration nudges once water reminders turn on', () => {
    const first = run({}, 11);
    expect(first.plan.some(p => p.category === 'hydration')).toBe(true);
    const second = run(
      { previousPlan: first.plan, skipCategories: ['hydration'] },
      12,
    );
    expect(second.plan.some(p => p.category === 'hydration')).toBe(false);
    assertInvariants(second.plan, { now: NOW, skip: ['hydration'] });
  });

  it("drops today's kept walk once the goal is met", () => {
    const now = at(2026, 10, 5, 10, 45);
    let checked = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
      const first = run({ now }, seed);
      if (
        !first.plan.some(
          p => p.dayKey === '2026-10-05' && p.category === 'walk',
        )
      )
        continue;
      checked += 1;
      const second = run(
        { now, previousPlan: first.plan, stepGoalMetToday: true },
        seed + 100,
      );
      expect(
        second.plan.some(
          p => p.dayKey === '2026-10-05' && p.category === 'walk',
        ),
      ).toBe(false);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('ignores a previous nudge outside the quiet-hours window', () => {
    const bad: PlannedNudge = {
      id: 'nudge-2026-10-06-0',
      dayKey: '2026-10-06',
      index: 0,
      category: 'walk',
      messageId: 'w01',
      title: 't',
      body: 'b',
      timestamp: at(2026, 10, 6, 22, 0),
    };
    const { plan } = run({ previousPlan: [bad] });
    expect(plan).not.toContainEqual(bad);
    assertInvariants(plan, { now: NOW });
  });
});

describe('messages', () => {
  it('never repeats a message within a plan', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const { plan } = run({ rng: mulberry32(seed) });
      const ids = plan.map(p => p.messageId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const p of plan) {
        const msg = NUDGE_MESSAGE_POOLS[p.category].find(
          m => m.id === p.messageId,
        )!;
        expect(msg).toBeDefined();
        expect(p.title).toBe(msg.title);
        expect(p.body).toBe(msg.body);
      }
    }
  });

  it('avoids recently used ids and records the new ones', () => {
    const recentMessageIds = {
      hydration: HYDRATION_MESSAGES.slice(0, 5).map(m => m.id),
      walk: WALK_MESSAGES.slice(0, 5).map(m => m.id),
      wake: WAKE_MESSAGES.slice(0, 5).map(m => m.id),
    };
    for (let seed = 1; seed <= 30; seed += 1) {
      const res = run({ recentMessageIds, rng: mulberry32(seed) });
      for (const p of res.plan) {
        expect(recentMessageIds[p.category]).not.toContain(p.messageId);
        expect(res.recentMessageIds[p.category]).toContain(p.messageId);
      }
      for (const cat of ['hydration', 'walk', 'wake'] as NudgeCategory[]) {
        expect(res.recentMessageIds[cat].length).toBeLessThanOrEqual(10);
      }
    }
  });

  it('falls back to the oldest recent id when the pool is exhausted', () => {
    const tiny = {
      hydration: [{ id: 'h1', title: 'H1', body: 'b' }],
      walk: [
        { id: 'w1', title: 'W1', body: 'b' },
        { id: 'w2', title: 'W2', body: 'b' },
      ],
      wake: [{ id: 'm1', title: 'M1', body: 'b' }],
    };
    const res = run({
      pools: tiny,
      skipCategories: ['wake', 'hydration'],
      recentMessageIds: { hydration: [], walk: ['w2', 'w1'], wake: [] },
      config: { horizonDays: 1 },
    });
    expect(res.plan).toHaveLength(1);
    expect(res.plan[0]!.messageId).toBe('w2');
  });

  it('still produces messages when a pool is smaller than the plan', () => {
    const tiny = {
      hydration: [{ id: 'h1', title: 'H1', body: 'b' }],
      walk: [{ id: 'w1', title: 'W1', body: 'b' }],
      wake: [{ id: 'm1', title: 'M1', body: 'b' }],
    };
    const { plan } = run({ pools: tiny });
    expect(plan.length).toBeGreaterThan(0);
    assertInvariants(plan, { now: NOW });
  });
});
