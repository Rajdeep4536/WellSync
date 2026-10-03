/**
 * Single source of truth for the Welcome hero animation. Pure TS (no RN
 * import) so it can be unit-tested: every pose is sampled once at module load
 * into lookup tables that a single native-driven clock interpolates.
 *
 * Sign convention (RN rotate, +clockwise, y down, figure faces +x). A limb at
 * 0deg hangs straight down; at angle θ it points along (-sinθ, cosθ).
 *   thigh / upper arm: negative = forward (or up in front)
 *   shin: positive = knee flex
 *   forearm: negative = elbow flex (hand forward / up)
 *   torso: positive = lean forward (pivot at the hip)
 *   head: negative = tilt back (pivot at the neck)
 */

export const CYCLE_MS = 10800;
export const STEP_MS = 40;
export const N = CYCLE_MS / STEP_MS; // 270
export const INPUT: number[] = Array.from({ length: N + 1 }, (_, i) => i / N);
/** Frame shown when motion is reduced: mid-run, full stride. */
export const STATIC_T = 1800 / CYCLE_MS;

export const SCENE_MS = 3600;
export const TH_L = 30;
export const SH_L = 30;
export const GROUND_Y = 160;
export const HIP = { x: 112, y: 96.5 } as const;

type Ease = (f: number) => number;
type Row = [number, number, Ease?];

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smoothstep = (a: number, b: number, u: number) => {
  const f = clamp01((u - a) / (b - a));
  return f * f * (3 - 2 * f);
};
export const cosEase: Ease = f => 0.5 - 0.5 * Math.cos(Math.PI * f);
export const easeOutCubic: Ease = f => 1 - Math.pow(1 - f, 3);
export const easeInCubic: Ease = f => f * f * f;
const linear: Ease = f => f;

/**
 * Piecewise interpolation. A row's ease applies to the segment ending at that
 * row (default cosEase); values are clamped at both ends.
 */
export function keys(rows: Row[], u: number): number {
  let prev: Row | undefined;
  for (const row of rows) {
    const [t1, v1, ease = cosEase] = row;
    if (u < t1) {
      if (!prev) {
        return v1;
      }
      const [t0, v0] = prev;
      return v0 + (v1 - v0) * ease((u - t0) / (t1 - t0));
    }
    prev = row;
  }
  return prev ? prev[1] : 0;
}

const NEUTRAL = {
  extraY: 0,
  torso: 0,
  head: 0,
  uaF: 6,
  faF: -12,
  uaB: -4,
  faB: -10,
  thF: -4,
  shF: 4,
  thB: 4,
  shB: 4,
  glassWorld: 0,
  glassOp: 0,
  water: 1,
  runFx: 0,
  stepBadge: 0,
  waterBadge: 0,
  flameBadge: 0,
  burst: 0,
  burstOp: 0,
  confetti: 0,
  confettiOp: 0,
  chipSteps: 0,
  chipWater: 0,
  chipStreak: 0,
};
type Raw = typeof NEUTRAL;

export const POSE_KEYS = [
  'rootY',
  'shadowSX',
  'torso',
  'head',
  'uaF',
  'faF',
  'uaB',
  'faB',
  'thF',
  'shF',
  'ftF',
  'thB',
  'shB',
  'ftB',
  'glassLocal',
  'glassOp',
  'water',
  'runFx',
  'stepBadge',
  'waterBadge',
  'flameBadge',
  'burst',
  'burstOp',
  'confetti',
  'confettiOp',
  'chipSteps',
  'chipWater',
  'chipStreak',
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number> & { extraY: number; env: number };

export const ROT_KEYS = [
  'torso',
  'head',
  'uaF',
  'faF',
  'uaB',
  'faB',
  'thF',
  'shF',
  'ftF',
  'thB',
  'shB',
  'ftB',
  'glassLocal',
] as const;
export type RotKey = (typeof ROT_KEYS)[number];

/** Chip highlight envelope, shared by all three scenes (local ms). */
const chipRows: Row[] = [
  [0, 0],
  [150, 0],
  [400, 1],
  [3200, 1],
  [3450, 0],
];

// --- A: RUN ---------------------------------------------------------------
const STRIDE_MS = 600;
const kneeRows: Row[] = [
  [0, 8],
  [0.2, 18],
  [0.45, 30],
  [0.7, 95],
  [0.85, 60],
  [1, 8],
];
const thigh = (x: number) => -30 * Math.cos(2 * Math.PI * x);
const knee = (x: number) => keys(kneeRows, x);

function sceneRun(u: number): { raw: Raw; env: number } {
  const env = smoothstep(0, 400, u) * (1 - smoothstep(3200, 3600, u));
  const p = (u % STRIDE_MS) / STRIDE_MS;
  const q = (p + 0.5) % 1;
  const c = Math.cos(2 * Math.PI * p);
  const run = {
    thF: thigh(p),
    shF: knee(p),
    thB: thigh(q),
    shB: knee(q),
    uaF: 38 * c,
    uaB: -38 * c,
    faF: -88 + 10 * c,
    faB: -88 + 10 * c,
    torso: 12,
    head: -8,
  };
  const raw: Raw = { ...NEUTRAL };
  (Object.keys(run) as (keyof typeof run)[]).forEach(k => {
    raw[k] = NEUTRAL[k] + env * (run[k] - NEUTRAL[k]);
  });
  raw.extraY = env * -5 * Math.pow(Math.sin(2 * Math.PI * p), 2);
  raw.runFx = smoothstep(100, 400, u) * (1 - smoothstep(3100, 3400, u));
  raw.stepBadge = keys(
    [
      [0, 0],
      [900, 0],
      [1150, 1],
      [3050, 1],
      [3300, 0],
    ],
    u,
  );
  raw.chipSteps = keys(chipRows, u);
  return { raw, env };
}

// --- B: DRINK -------------------------------------------------------------
const DRINK_T = [0, 500, 900, 1500, 2700, 3100, 3600];
const drinkCol = (vals: number[]): Row[] =>
  DRINK_T.map((t, i) => [t, vals[i] ?? 0] as Row);
const DRINK = {
  uaF: drinkCol([6, -18, -18, -62, -62, -18, NEUTRAL.uaF]),
  faF: drinkCol([-12, -95, -95, -125, -125, -95, NEUTRAL.faF]),
  glassWorld: drinkCol([0, 0, 0, -70, -70, 0, 0]),
  head: drinkCol([0, 0, 0, -16, -16, 0, 0]),
  torso: drinkCol([0, 0, 0, -5, -5, 0, 0]),
  uaB: drinkCol([-4, 8, 8, 8, 8, 8, NEUTRAL.uaB]),
  faB: drinkCol([-10, -10, -10, -10, -10, -10, NEUTRAL.faB]),
};

function sceneDrink(u: number): Raw {
  const raw: Raw = { ...NEUTRAL };
  (Object.keys(DRINK) as (keyof typeof DRINK)[]).forEach(k => {
    raw[k] = keys(DRINK[k], u);
  });
  if (u > 1500 && u < 2700) {
    raw.head += 2 * Math.sin((2 * Math.PI * (u - 1500)) / 600); // two gulps
  }
  raw.glassOp = keys(
    [
      [0, 0],
      [250, 0],
      [500, 1],
      [3100, 1],
      [3400, 0],
    ],
    u,
  );
  raw.water = keys(
    [
      [0, 1],
      [1500, 1],
      [2700, 0.3, linear],
      [3450, 0.3],
      [3500, 1, linear],
    ],
    u,
  );
  raw.waterBadge = keys(
    [
      [0, 0],
      [2750, 0],
      [3000, 1],
      [3250, 1],
      [3450, 0],
    ],
    u,
  );
  raw.chipWater = keys(chipRows, u);
  return raw;
}

// --- C: STREAK ------------------------------------------------------------
const STREAK_T = [0, 400, 650, 900, 1150, 1400, 2800, 3400, 3600];
const VICTORY = {
  torso: 0,
  head: -6,
  uaF: -150,
  faF: -20,
  uaB: 150,
  faB: 20,
  thF: -4,
  shF: 4,
  thB: 4,
  shB: 4,
};
type StreakCol = keyof typeof VICTORY;
const streakCol = (k: StreakCol, mid: number[]): Row[] =>
  STREAK_T.map(
    (t, i) =>
      [
        t,
        [NEUTRAL[k], ...mid, VICTORY[k], VICTORY[k], NEUTRAL[k], NEUTRAL[k]][
          i
        ] ?? NEUTRAL[k],
      ] as Row,
  );
// mid = crouch(400), anticipation(650), apex(900), land(1150)
const STREAK: Record<StreakCol, Row[]> = {
  torso: streakCol('torso', [16, 16, -4, 8]),
  head: streakCol('head', [-10, -10, -6, -6]),
  uaF: streakCol('uaF', [40, 40, -150, -155]),
  faF: streakCol('faF', [-30, -30, -10, -10]),
  uaB: streakCol('uaB', [45, 45, 150, 155]),
  faB: streakCol('faB', [-30, -30, 10, 10]),
  thF: streakCol('thF', [-38, -38, -10, -20]),
  shF: streakCol('shF', [72, 72, 20, 40]),
  thB: streakCol('thB', [-30, -30, 8, -16]),
  shB: streakCol('shB', [64, 64, 30, 36]),
};
const STREAK_Y: Row[] = [
  [0, 0],
  [400, 0],
  [650, 0],
  [900, -10, easeOutCubic],
  [1150, 0, easeInCubic],
];

function sceneStreak(u: number): Raw {
  const raw: Raw = { ...NEUTRAL };
  (Object.keys(STREAK) as StreakCol[]).forEach(k => {
    raw[k] = keys(STREAK[k], u);
  });
  raw.extraY = keys(STREAK_Y, u);
  if (u > 1400 && u < 2800) {
    const v = u - 1400;
    raw.extraY = -3 * Math.pow(Math.sin((Math.PI * v) / 350), 2);
    const pump = 8 * Math.sin((2 * Math.PI * v) / 700);
    raw.uaF += pump;
    raw.uaB -= pump;
  }
  raw.flameBadge = keys(
    [
      [0, 0],
      [850, 0],
      [1100, 1],
      [2950, 1],
      [3200, 0],
    ],
    u,
  );
  // Ring: expands once, then (invisible) eases back to 0 so the progress
  // track never jumps through mid values while visible.
  if (u >= 950 && u < 1550) {
    raw.burst = easeOutCubic((u - 950) / 600);
    raw.burstOp = 0.55 * (1 - raw.burst);
  } else if (u >= 1550) {
    raw.burst = keys(
      [
        [1550, 1],
        [3200, 1],
        [3500, 0],
      ],
      u,
    );
  }
  if (u >= 1000 && u < 2400) {
    const c = (u - 1000) / 1400;
    raw.confetti = c;
    raw.confettiOp = c < 0.03 ? c / 0.03 : c < 0.7 ? 1 : 1 - (c - 0.7) / 0.3;
  } else if (u >= 2400) {
    raw.confetti = keys(
      [
        [2400, 1],
        [3200, 1],
        [3500, 0],
      ],
      u,
    );
  }
  raw.chipStreak = keys(chipRows, u);
  return raw;
}

// --- Post-processing ------------------------------------------------------
const rad = (d: number) => (d * Math.PI) / 180;
export const footY = (a: number, b: number) =>
  TH_L * Math.cos(rad(a)) + SH_L * Math.cos(rad(a + b));

export function poseAt(ms: number): Pose {
  const m = ((ms % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
  let raw: Raw;
  let env = 0;
  if (m < SCENE_MS) {
    const r = sceneRun(m);
    raw = r.raw;
    env = r.env;
  } else if (m < 2 * SCENE_MS) {
    raw = sceneDrink(m - SCENE_MS);
  } else {
    raw = sceneStreak(m - 2 * SCENE_MS);
  }
  const comp = 1 - 0.5 * env;
  const rootY =
    60 -
    Math.max(footY(raw.thF, raw.shF), footY(raw.thB, raw.shB)) +
    raw.extraY;
  return {
    rootY,
    extraY: raw.extraY,
    env,
    shadowSX: Math.min(1, Math.max(0.75, 1 + 0.018 * raw.extraY)),
    torso: raw.torso,
    head: raw.head,
    uaF: raw.uaF,
    faF: raw.faF,
    uaB: raw.uaB,
    faB: raw.faB,
    thF: raw.thF,
    shF: raw.shF,
    ftF: -(raw.thF + raw.shF) * comp,
    thB: raw.thB,
    shB: raw.shB,
    ftB: -(raw.thB + raw.shB) * comp,
    glassLocal: raw.glassWorld - (raw.torso + raw.uaF + raw.faF),
    glassOp: raw.glassOp,
    water: raw.water,
    runFx: raw.runFx,
    stepBadge: raw.stepBadge,
    waterBadge: raw.waterBadge,
    flameBadge: raw.flameBadge,
    burst: raw.burst,
    burstOp: raw.burstOp,
    confetti: raw.confetti,
    confettiOp: raw.confettiOp,
    chipSteps: raw.chipSteps,
    chipWater: raw.chipWater,
    chipStreak: raw.chipStreak,
  };
}

// poseAt wraps CYCLE_MS to 0; every scene also ends on NEUTRAL, so the last
// sample equals the first and the native loop wraps seamlessly.
const SAMPLES = INPUT.map(x => poseAt(x * CYCLE_MS));

export const TRACKS = Object.fromEntries(
  POSE_KEYS.map(k => [k, SAMPLES.map(s => s[k])]),
) as Record<PoseKey, number[]>;

export const DEG_TRACKS = Object.fromEntries(
  ROT_KEYS.map(k => [k, TRACKS[k].map(v => `${v.toFixed(2)}deg`)]),
) as Record<RotKey, string[]>;

export const isRotKey = (k: PoseKey): k is RotKey =>
  (ROT_KEYS as readonly string[]).includes(k);
