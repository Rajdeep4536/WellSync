// These cases only mean something in a zone with DST. jest.config.js sets
// TZ=America/New_York through globalSetup (jest.tz.js), so they always run.
// The guard below only matters if that setup is bypassed.

import { planNudges, type BusyTrigger } from '../nudgePlanner';

const MIN = 60_000;

/* eslint-disable no-bitwise -- seeded PRNG */
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/* eslint-enable no-bitwise */

const at = (y: number, mo: number, d: number, h = 0, m = 0) =>
  new Date(y, mo - 1, d, h, m).getTime();

const minuteOf = (ts: number) => {
  const d = new Date(ts);
  return d.getHours() * 60 + d.getMinutes();
};

const recent = () => ({ hydration: [], walk: [], wake: [] });

const isUsEastern =
  at(2026, 3, 9) - at(2026, 3, 8) === 23 * 60 * MIN &&
  at(2026, 11, 2) - at(2026, 11, 1) === 25 * 60 * MIN;

(isUsEastern ? describe : describe.skip)(
  'DST-safe local times (US DST rules)',
  () => {
    it.each([
      ['spring forward', at(2026, 3, 7, 7, 0)],
      ['fall back', at(2026, 10, 31, 7, 0)],
    ])('keeps wall-clock quiet hours across %s', (_label, now) => {
      for (let seed = 1; seed <= 30; seed += 1) {
        const { plan } = planNudges({
          now,
          rng: mulberry32(seed),
          busy: [],
          skipCategories: [],
          stepGoalMetToday: false,
          previousPlan: [],
          recentMessageIds: recent(),
        });
        expect(plan).toHaveLength(6);
        for (const p of plan) {
          const m = minuteOf(p.timestamp);
          expect(m).toBeGreaterThanOrEqual(9 * 60);
          expect(m).toBeLessThanOrEqual(20 * 60);
          expect(m % 5).toBe(0);
        }
      }
    });

    it('expands a daily busy trigger at the same wall-clock time after the switch', () => {
      // Daily 12:00 trigger first set on Saturday before spring forward.
      const busy: BusyTrigger[] = [
        { timestamp: at(2026, 3, 7, 12, 0), repeatDaily: true },
      ];
      const now = at(2026, 3, 7, 7, 0);
      for (let seed = 1; seed <= 30; seed += 1) {
        const { plan } = planNudges({
          now,
          rng: mulberry32(seed),
          busy,
          skipCategories: [],
          stepGoalMetToday: false,
          previousPlan: [],
          recentMessageIds: recent(),
        });
        for (const p of plan) {
          const d = new Date(p.timestamp);
          const noon = new Date(
            d.getFullYear(),
            d.getMonth(),
            d.getDate(),
            12,
            0,
          ).getTime();
          expect(Math.abs(p.timestamp - noon)).toBeGreaterThanOrEqual(
            180 * MIN,
          );
        }
      }
    });
  },
);
