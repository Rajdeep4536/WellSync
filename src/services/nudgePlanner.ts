/**
 * Pure planner for "Fun nudges": decides WHEN and WHAT to send over a rolling
 * horizon. No notifee / React Native / dayjs imports, so it runs in plain jest
 * with a fixed clock and a seeded RNG.
 *
 * Rules (all configurable):
 *  - only between allowedStartMin and latestFireMin local time (09:00–20:00,
 *    leaving an hour of slack before 21:00 because delivery is inexact);
 *  - at most maxPerDay per local day, counting nudges that already fired;
 *  - at least minGapMin from every other app notification AND every other
 *    nudge (daily-repeating triggers are expanded onto every day). Water
 *    reminders count like any other notification, so users with frequent
 *    water reminders simply get fewer (or no) nudges — never a pile-up;
 *  - each category only inside its own window, wake only as the day's first;
 *  - never the same category twice in a row within a day; across midnight a
 *    different category is preferred (a hard rule there would leave a
 *    walk-only user with one nudge every few days);
 *  - skipped categories and today's walk (when the goal is met) are dropped;
 *  - still-valid future nudges from the previous plan are kept unchanged so
 *    opening the app does not reshuffle times;
 *  - messages do not repeat within a plan or against recently used ids.
 *
 * Local times are built with `new Date(y, m, d, h, mm)`, so DST days work:
 * each candidate is a wall-clock time and gaps are checked in real ms.
 */

import {
  NUDGE_MESSAGE_POOLS,
  type NudgeCategory,
  type NudgeMessage,
} from './nudgeMessages';

export type { NudgeCategory, NudgeMessage } from './nudgeMessages';

export const NUDGE_CATEGORIES: NudgeCategory[] = ['wake', 'hydration', 'walk'];

export type BusyTrigger = {
  timestamp: number;
  repeatDaily: boolean;
  /** Overrides `minGapMin` for this trigger only (e.g. water reminders). */
  gapMin?: number;
};

export type PlannedNudge = {
  id: string;
  dayKey: string;
  index: number;
  category: NudgeCategory;
  messageId: string;
  title: string;
  body: string;
  timestamp: number;
};

export type NudgeConfig = {
  allowedStartMin: number;
  latestFireMin: number;
  maxPerDay: number;
  minGapMin: number;
  horizonDays: number;
  minLeadMin: number;
  roundToMin: number;
  windows: Record<NudgeCategory, [number, number]>;
};

export const DEFAULT_NUDGE_CONFIG: NudgeConfig = {
  allowedStartMin: 9 * 60,
  latestFireMin: 20 * 60,
  maxPerDay: 2,
  minGapMin: 180,
  horizonDays: 3,
  minLeadMin: 15,
  roundToMin: 5,
  windows: {
    wake: [9 * 60, 10 * 60 + 30],
    hydration: [10 * 60 + 30, 19 * 60 + 30],
    walk: [11 * 60, 20 * 60],
  },
};

export type RecentMessageIds = Record<NudgeCategory, string[]>;

export type PlanInput = {
  now: number;
  rng: () => number;
  config?: Partial<NudgeConfig>;
  /** Every other scheduled app notification trigger. */
  busy: BusyTrigger[];
  /** e.g. ['hydration'] while water reminders are scheduled. */
  skipCategories: NudgeCategory[];
  stepGoalMetToday: boolean;
  /** The plan saved last time (past and future entries). */
  previousPlan: PlannedNudge[];
  recentMessageIds: Partial<RecentMessageIds>;
  pools?: Record<NudgeCategory, NudgeMessage[]>;
};

export type PlanResult = {
  plan: PlannedNudge[];
  recentMessageIds: RecentMessageIds;
};

const MINUTE = 60_000;
const DAY_MS = 24 * 60 * MINUTE;

// --- Local-time helpers ------------------------------------------------------

const dayStart = (now: number, offset: number): Date => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
};

const atMinute = (day: Date, minuteOfDay: number): number =>
  new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    Math.floor(minuteOfDay / 60),
    minuteOfDay % 60,
  ).getTime();

export const toDayKey = (ts: number | Date): string => {
  const d = typeof ts === 'number' ? new Date(ts) : ts;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

const minuteOfDay = (ts: number): number => {
  const d = new Date(ts);
  return d.getHours() * 60 + d.getMinutes();
};

const shuffle = <T>(items: T[], rng: () => number): T[] => {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

const pickIndex = (length: number, rng: () => number): number =>
  Math.min(length - 1, Math.max(0, Math.floor(rng() * length)));

// --- Busy expansion ----------------------------------------------------------

export type BusyTime = { timestamp: number; gapMs: number };

/**
 * Concrete busy timestamps covering [now - gap, horizon end + gap], each with
 * the gap (ms) a nudge must keep from it.
 */
export const expandBusy = (
  busy: BusyTrigger[],
  now: number,
  horizonDays: number,
  defaultGapMin: number = DEFAULT_NUDGE_CONFIG.minGapMin,
): BusyTime[] => {
  const out: BusyTime[] = [];
  for (const b of busy) {
    if (!Number.isFinite(b.timestamp)) continue;
    const gapMin =
      typeof b.gapMin === 'number' && Number.isFinite(b.gapMin) && b.gapMin >= 0
        ? b.gapMin
        : defaultGapMin;
    const gapMs = gapMin * MINUTE;
    if (!b.repeatDaily) {
      out.push({ timestamp: b.timestamp, gapMs });
      continue;
    }
    const m = minuteOfDay(b.timestamp);
    // One occurrence per local day (wall clock), from yesterday to one day
    // past the horizon, so gaps across midnight are covered too.
    for (let offset = -1; offset <= horizonDays; offset += 1) {
      out.push({ timestamp: atMinute(dayStart(now, offset), m), gapMs });
    }
  }
  return out.sort((a, b) => a.timestamp - b.timestamp);
};

// --- Planner -----------------------------------------------------------------

type Slot = { timestamp: number; category: NudgeCategory; dayKey: string };

export function planNudges(input: PlanInput): PlanResult {
  const cfg: NudgeConfig = {
    ...DEFAULT_NUDGE_CONFIG,
    ...input.config,
    windows: { ...DEFAULT_NUDGE_CONFIG.windows, ...input.config?.windows },
  };
  const pools = input.pools ?? NUDGE_MESSAGE_POOLS;
  const { now, rng } = input;
  const gapMs = cfg.minGapMin * MINUTE;
  const skip = new Set(input.skipCategories);
  const todayKey = toDayKey(now);
  const dayKeys = Array.from({ length: cfg.horizonDays }, (_, i) =>
    toDayKey(dayStart(now, i)),
  );
  const busyTimes = expandBusy(
    input.busy,
    now,
    cfg.horizonDays,
    cfg.minGapMin,
  );

  const recent: RecentMessageIds = {
    hydration: [...(input.recentMessageIds.hydration ?? [])],
    walk: [...(input.recentMessageIds.walk ?? [])],
    wake: [...(input.recentMessageIds.wake ?? [])],
  };

  // Past nudges (already delivered or due) from the last ~day count as history:
  // they enforce the gap, the daily cap and "no same category back-to-back".
  const previous = [...input.previousPlan].sort(
    (a, b) => a.timestamp - b.timestamp,
  );
  // Anything due within the next minute is treated as already delivered.
  const history = previous.filter(
    p => p.timestamp <= now + MINUTE && p.timestamp > now - 2 * DAY_MS,
  );

  const timeline: PlannedNudge[] = [...history];
  const sortTimeline = () => timeline.sort((a, b) => a.timestamp - b.timestamp);

  const inWindow = (cat: NudgeCategory, ts: number): boolean => {
    const m = minuteOfDay(ts);
    const [ws, we] = cfg.windows[cat];
    return (
      m >= Math.max(ws, cfg.allowedStartMin) &&
      m <= Math.min(we, cfg.latestFireMin)
    );
  };

  const categoryAllowed = (cat: NudgeCategory, dayKey: string): boolean =>
    !skip.has(cat) &&
    !(cat === 'walk' && dayKey === todayKey && input.stepGoalMetToday);

  const countOnDay = (dayKey: string): number =>
    timeline.filter(p => p.dayKey === dayKey).length;

  /** All rules except message choice, checked against the current timeline. */
  const fits = (slot: Slot, earliest: number): boolean => {
    if (slot.timestamp < earliest) return false;
    if (!categoryAllowed(slot.category, slot.dayKey)) return false;
    if (!inWindow(slot.category, slot.timestamp)) return false;
    if (toDayKey(slot.timestamp) !== slot.dayKey) return false;
    for (const b of busyTimes) {
      if (Math.abs(b.timestamp - slot.timestamp) < b.gapMs) return false;
    }
    let prev: PlannedNudge | undefined;
    let next: PlannedNudge | undefined;
    for (const p of timeline) {
      if (Math.abs(p.timestamp - slot.timestamp) < gapMs) return false;
      if (p.timestamp < slot.timestamp) prev = p;
      else if (!next) next = p;
    }
    if (prev && prev.dayKey === slot.dayKey && prev.category === slot.category)
      return false;
    if (next && next.dayKey === slot.dayKey && next.category === slot.category)
      return false;
    if (slot.category === 'wake' && prev && prev.dayKey === slot.dayKey)
      return false;
    if (next?.category === 'wake' && next.dayKey === slot.dayKey) return false;
    return true;
  };

  /** Same category as the neighbouring nudge on the previous/next day. */
  const crossDayRepeat = (slot: Slot): boolean => {
    let prev: PlannedNudge | undefined;
    let next: PlannedNudge | undefined;
    for (const p of timeline) {
      if (p.timestamp < slot.timestamp) prev = p;
      else if (!next) next = p;
    }
    return (
      (!!prev &&
        prev.dayKey !== slot.dayKey &&
        prev.category === slot.category) ||
      (!!next && next.dayKey !== slot.dayKey && next.category === slot.category)
    );
  };

  // 1) Keep still-valid future nudges from the previous plan, unchanged.
  const usedMessageIds = new Set<string>(history.map(p => p.messageId));
  for (const p of previous) {
    if (!dayKeys.includes(p.dayKey)) continue;
    if (countOnDay(p.dayKey) >= cfg.maxPerDay) continue;
    if (timeline.some(t => t.id === p.id)) continue;
    if (!fits(p, now + MINUTE)) continue;
    timeline.push(p);
    sortTimeline();
    usedMessageIds.add(p.messageId);
  }

  // 2) Fill the remaining slots day by day.
  const pickMessage = (cat: NudgeCategory): NudgeMessage | null => {
    const catPool = pools[cat];
    if (!catPool || catPool.length === 0) return null;
    const recentSet = new Set(recent[cat]);
    let options = catPool.filter(
      m => !recentSet.has(m.id) && !usedMessageIds.has(m.id),
    );
    if (options.length === 0) {
      // Pool exhausted: reuse the oldest recent id that this plan has not used.
      const oldest = recent[cat].find(
        id => !usedMessageIds.has(id) && catPool.some(m => m.id === id),
      );
      options = oldest
        ? catPool.filter(m => m.id === oldest)
        : catPool.filter(m => !usedMessageIds.has(m.id));
      if (options.length === 0) options = catPool;
    }
    const chosen = options[pickIndex(options.length, rng)]!;
    const keep = Math.max(0, Math.min(10, catPool.length - 3));
    const nextRecent = [
      ...recent[cat].filter(id => id !== chosen.id),
      chosen.id,
    ];
    recent[cat] = keep > 0 ? nextRecent.slice(-keep) : [];
    usedMessageIds.add(chosen.id);
    return chosen;
  };

  const earliestNew = now + cfg.minLeadMin * MINUTE;
  for (let d = 0; d < cfg.horizonDays; d += 1) {
    const day = dayStart(now, d);
    const dayKey = dayKeys[d]!;
    while (countOnDay(dayKey) < cfg.maxPerDay) {
      const isFirst = countOnDay(dayKey) === 0;
      const candidates = shuffle(NUDGE_CATEGORIES, rng).filter(c =>
        categoryAllowed(c, dayKey),
      );
      const step = Math.max(1, cfg.roundToMin);
      const pointsByCat = new Map<
        NudgeCategory,
        { ts: number; soft: boolean }[]
      >();
      for (const cat of candidates) {
        const [ws, we] = cfg.windows[cat];
        const from = Math.ceil(Math.max(ws, cfg.allowedStartMin) / step) * step;
        const to = Math.min(we, cfg.latestFireMin);
        const points: { ts: number; soft: boolean }[] = [];
        for (let m = from; m <= to; m += step) {
          const ts = atMinute(day, m);
          const slot = { timestamp: ts, category: cat, dayKey };
          if (fits(slot, earliestNew))
            points.push({ ts, soft: crossDayRepeat(slot) });
        }
        pointsByCat.set(cat, points);
      }
      let placed = false;
      // Pass 1 honours the soft cross-midnight rule; pass 2 relaxes it.
      for (const allowSoft of [false, true]) {
        for (const cat of candidates) {
          const points = (pointsByCat.get(cat) ?? [])
            .filter(p => allowSoft || !p.soft)
            .map(p => p.ts);
          if (points.length === 0) continue;
          // For the day's first slot, prefer times that still leave room for a
          // second one before the cut-off.
          let pool = points;
          if (isFirst && cfg.maxPerDay > 1) {
            const roomy = points.filter(
              ts => ts <= atMinute(day, cfg.latestFireMin) - gapMs,
            );
            if (roomy.length > 0) pool = roomy;
          }
          const timestamp = pool[pickIndex(pool.length, rng)]!;
          const message = pickMessage(cat);
          if (!message) continue;
          const taken = new Set(
            timeline.filter(p => p.dayKey === dayKey).map(p => p.index),
          );
          let index = 0;
          while (taken.has(index)) index += 1;
          timeline.push({
            id: `nudge-${dayKey}-${index}`,
            dayKey,
            index,
            category: cat,
            messageId: message.id,
            title: message.title,
            body: message.body,
            timestamp,
          });
          sortTimeline();
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) break;
    }
  }

  // Keep the last day of history (cap + category alternation) plus the future.
  const plan = timeline.filter(
    p => p.timestamp > now - DAY_MS || p.dayKey === todayKey,
  );
  return { plan, recentMessageIds: recent };
}
