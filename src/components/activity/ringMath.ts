/** Geometry helpers for ActivityRings (all values in dp). */

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Radius of ring `i` (0 = outermost). */
export const ringRadius = (size: number, stroke: number, gap: number, i: number) =>
  size / 2 - stroke / 2 - i * (stroke + gap);

export const circumference = (r: number) => 2 * Math.PI * r;

/**
 * Point on a ring at `frac` of a lap, in the ring group's own (already
 * rotated by -90deg) frame, so frac 0 is 12 o'clock on screen.
 */
export const pointOnRing = (c: number, r: number, frac: number) => {
  const angle = 2 * Math.PI * frac;
  return { x: c + r * Math.cos(angle), y: c + r * Math.sin(angle) };
};

/** Hero ring size for a window width (screen padding 32 + card padding 40). */
export const sizeFor = (width: number) => clamp(width - 32 - 40, 200, 240);
export const strokeFor = (size: number) => Math.round(size * 0.086);
export const gapFor = (size: number) => Math.round(size * 0.018);

/** Smallest visible progress, so a tiny non-zero value still shows a dot. */
export const MIN_VISIBLE_PROGRESS = 0.015;

/** Display target: tiny values become a dot, then capped at `maxLaps`. */
export const displayTarget = (progress: number, maxLaps: number) => {
  const p = Number.isFinite(progress) ? Math.max(0, progress) : 0;
  if (p === 0) {
    return 0;
  }
  return Math.min(Math.max(p, MIN_VISIBLE_PROGRESS), maxLaps);
};

const parseHex = (hex: string) => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(ch => ch + ch).join('') : h.slice(0, 6);
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) || 0);
};

/** `#RRGGBB` → `rgba(r,g,b,alpha)`. */
export const withAlpha = (hex: string, alpha: number) => {
  if (!hex.startsWith('#')) {
    return hex;
  }
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

/** Linear mix of two #RRGGBB colours (t = 0 → a, 1 → b). */
export const mixHex = (a: string, b: string, t: number) => {
  if (!a.startsWith('#') || !b.startsWith('#')) {
    return t < 0.5 ? a : b;
  }
  const ca = parseHex(a);
  const cb = parseHex(b);
  const k = clamp(t, 0, 1);
  const out = ca.map((v, i) => Math.round(v + ((cb[i] ?? v) - v) * k));
  return `#${out.map(v => v.toString(16).padStart(2, '0')).join('')}`;
};

/**
 * The ring gradient runs from the start point (12 o'clock, colour 0) across
 * the circle to 6 o'clock (colour 1). Colour weight at `frac` of a lap.
 */
export const gradientWeightAt = (frac: number) => (1 - Math.cos(2 * Math.PI * frac)) / 2;
