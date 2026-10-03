import {
  CYCLE_MS,
  INPUT,
  POSE_KEYS,
  SCENE_MS,
  STATIC_T,
  STEP_MS,
  TRACKS,
  footY,
  poseAt,
} from '../activityTimeline';

const rad = (d: number) => (d * Math.PI) / 180;
const rot = (x: number, y: number, deg: number) => {
  const a = rad(deg);
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  };
};

/** World y of a hand: hip -> shoulder (torso frame) -> upper arm -> forearm. */
function handY(ms: number, side: 'F' | 'B') {
  const p = poseAt(ms);
  const ua = side === 'F' ? p.uaF : p.uaB;
  const fa = side === 'F' ? p.faF : p.faB;
  const sh = rot(side === 'F' ? 1 : -1, -40, p.torso);
  const a1 = p.torso + ua;
  const a2 = a1 + fa;
  return (
    96.5 + p.rootY + sh.y + 22 * Math.cos(rad(a1)) + 20 * Math.cos(rad(a2))
  );
}

const samples = (from: number, to: number) => {
  const out: number[] = [];
  for (let ms = from; ms <= to; ms += STEP_MS / 4) {
    out.push(ms);
  }
  return out;
};

describe('activityTimeline', () => {
  it('wraps seamlessly', () => {
    const a = poseAt(0);
    const b = poseAt(CYCLE_MS - 1e-6);
    POSE_KEYS.forEach(k => {
      expect(b[k]).toBeCloseTo(a[k], 3);
    });
    expect(poseAt(CYCLE_MS)).toEqual(a);
    [
      'glassOp',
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
    ].forEach(k => expect(a[k as keyof typeof a]).toBe(0));
  });

  it('builds finite tracks with one value per input', () => {
    POSE_KEYS.forEach(k => {
      expect(TRACKS[k]).toHaveLength(INPUT.length);
      TRACKS[k].forEach(v => expect(Number.isFinite(v)).toBe(true));
    });
  });

  it('has a strictly increasing input range', () => {
    for (let i = 1; i < INPUT.length; i++) {
      expect(INPUT[i]).toBeGreaterThan(INPUT[i - 1] ?? -1);
    }
  });

  it('keeps the lowest foot on the ground while running', () => {
    samples(0, SCENE_MS).forEach(ms => {
      const p = poseAt(ms);
      const lowest = Math.max(footY(p.thF, p.shF), footY(p.thB, p.shB));
      expect(Math.abs(p.rootY - p.extraY + lowest - 60)).toBeLessThan(0.5);
    });
  });

  it('keeps both hands inside the box during the streak', () => {
    samples(2 * SCENE_MS, 3 * SCENE_MS).forEach(ms => {
      expect(handY(ms, 'F')).toBeGreaterThanOrEqual(6);
      expect(handY(ms, 'B')).toBeGreaterThanOrEqual(6);
    });
  });

  it('shows a full stride at the static frame', () => {
    const p = poseAt(STATIC_T * CYCLE_MS);
    expect(p.thF).toBeCloseTo(-30, 1);
    expect(p.thB).toBeCloseTo(30, 1);
    expect(p.runFx).toBe(1);
    expect(p.stepBadge).toBe(1);
  });

  it('only refills the water while the glass is hidden', () => {
    for (let i = 1; i < INPUT.length; i++) {
      if ((TRACKS.water[i] ?? 0) > (TRACKS.water[i - 1] ?? 0)) {
        expect(TRACKS.glassOp[i]).toBe(0);
        expect(TRACKS.glassOp[i - 1]).toBe(0);
      }
    }
  });

  it('never fades the burst ring or confetti through a reset', () => {
    // Opacity tracks are zero whenever their progress track decreases.
    (['burst', 'confetti'] as const).forEach(k => {
      const op = k === 'burst' ? TRACKS.burstOp : TRACKS.confettiOp;
      for (let i = 1; i < INPUT.length; i++) {
        if ((TRACKS[k][i] ?? 0) < (TRACKS[k][i - 1] ?? 0)) {
          expect(op[i]).toBeLessThan(0.02);
          expect(op[i - 1]).toBeLessThan(0.02);
        }
      }
    });
  });
});
