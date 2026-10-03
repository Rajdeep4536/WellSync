import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';

import { useReduceMotion } from '../auth/useReduceMotion';
import { useIntroDone } from '../../theme/introGate';
import { useAppTheme } from '../../theme/ThemeProvider';
import { motion } from '../../theme/tokens';
import {
  circumference,
  displayTarget,
  gradientWeightAt,
  mixHex,
  pointOnRing,
  ringRadius,
} from './ringMath';

export type RingSpec = {
  key: string;
  /** UNCLAMPED value / goal (1 = goal, 1.5 = 150%). */
  progress: number;
  colors: [string, string];
  lapColors: [string, string];
  trackColor: string;
};

type Props = {
  /** Outer → inner. */
  rings: RingSpec[];
  size?: number;
  strokeWidth?: number;
  gap?: number;
  maxLaps?: 1 | 2;
  duration?: number;
  stagger?: number;
  startDelay?: number;
  glow?: boolean;
  accessibilityLabel: string;
  /** Centre content, absolutely centred. */
  children?: React.ReactNode;
};

type RingInterps = {
  C: number;
  lap1Offset: Animated.AnimatedInterpolation<number>;
  lap2Offset: Animated.AnimatedInterpolation<number>;
  lap2Opacity: Animated.AnimatedInterpolation<number>;
};

type RingSlot = {
  drive: Animated.Value;
  cap: Animated.Value;
  running: Animated.CompositeAnimation | null;
  capRunning: Animated.CompositeAnimation | null;
  /** Cached per circumference so re-renders don't rebuild Animated nodes. */
  interps: RingInterps | null;
};

function interpsFor(slot: RingSlot, C: number): RingInterps {
  if (slot.interps && slot.interps.C === C) {
    return slot.interps;
  }
  const d = slot.drive;
  slot.interps = {
    C,
    lap1Offset: d.interpolate({
      inputRange: [0, 1],
      outputRange: [C, 0],
      extrapolate: 'clamp',
    }),
    lap2Offset: d.interpolate({
      inputRange: [1, 2],
      outputRange: [C, 0],
      extrapolate: 'clamp',
    }),
    // Hide lap 2's zero-length round cap until lap 1 is complete.
    lap2Opacity: d.interpolate({
      inputRange: [0.999, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
  };
  return slot.interps;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedG = Animated.createAnimatedComponent(G);

const UPDATE_EPSILON = 0.002;
const CAP_FADE_MS = 160;
/** How far (dp) the overflow cap's shadow sits ahead of the head. */
const CAP_SHADOW_LEAD_DP = 3;

function ActivityRingsImpl({
  rings,
  size = 232,
  strokeWidth,
  gap,
  maxLaps = 2,
  duration = motion.ringFill,
  stagger = motion.ringStagger,
  startDelay = motion.ringStart,
  glow,
  accessibilityLabel,
  children,
}: Props) {
  const { t, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const introDone = useIntroDone();
  const stroke = strokeWidth ?? Math.round(size * 0.086);
  const ringGap = gap ?? Math.round(size * 0.018);
  const c = size / 2;
  const showGlow = (glow ?? isDark) && t.ringGlowOpacity > 0;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const targets = rings.map(r => displayTarget(r.progress, maxLaps));
  const targetsKey = targets.join('|');

  // One driver + cap opacity + running animation per ring index
  // (the ring count is fixed for a given use).
  const slots = useRef<RingSlot[]>([]);
  while (slots.current.length < rings.length) {
    slots.current.push({
      drive: new Animated.Value(0),
      cap: new Animated.Value(0),
      running: null,
      capRunning: null,
      interps: null,
    });
  }
  const lastTargets = useRef<number[] | null>(null);

  useEffect(() => {
    // Hold the mount fill until the launch splash is gone (see introGate).
    if (!introDone && !reduceMotion) {
      return;
    }
    const showCap = (slot: RingSlot) => {
      const anim = Animated.timing(slot.cap, {
        toValue: 1,
        duration: CAP_FADE_MS,
        useNativeDriver: false,
      });
      slot.capRunning = anim;
      anim.start(() => {
        if (slot.capRunning === anim) {
          slot.capRunning = null;
        }
      });
    };
    const hideCap = (slot: RingSlot) => {
      slot.capRunning?.stop();
      slot.capRunning = null;
      slot.cap.setValue(0);
    };
    const run = (slot: RingSlot, anim: Animated.CompositeAnimation) => {
      slot.running?.stop();
      slot.drive.stopAnimation();
      slot.running = anim;
      anim.start(({ finished }) => {
        if (finished) {
          slot.running = null;
          showCap(slot);
        }
      });
    };
    const active = slots.current.slice(0, targets.length);
    const previous = lastTargets.current;
    lastTargets.current = targets;

    if (reduceMotion) {
      active.forEach((slot, i) => {
        slot.running?.stop();
        slot.running = null;
        slot.drive.stopAnimation();
        slot.drive.setValue(targets[i] ?? 0);
        slot.capRunning?.stop();
        slot.capRunning = null;
        slot.cap.setValue(1);
      });
      return;
    }

    if (!previous) {
      // Mount: staggered one-shot fills.
      active.forEach((slot, i) => {
        hideCap(slot);
        run(
          slot,
          Animated.sequence([
            Animated.delay(startDelay + i * stagger),
            Animated.timing(slot.drive, {
              toValue: targets[i] ?? 0,
              duration,
              easing: Easing.bezier(0.22, 1, 0.36, 1),
              useNativeDriver: false,
            }),
          ]),
        );
      });
      return;
    }

    // Update: continue from the current value, no reset.
    active.forEach((slot, i) => {
      const target = targets[i] ?? 0;
      if (Math.abs(target - (previous[i] ?? 0)) < UPDATE_EPSILON) {
        return;
      }
      hideCap(slot);
      run(
        slot,
        Animated.timing(slot.drive, {
          toValue: target,
          duration: motion.ringUpdate,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
      );
    });
    // targetsKey captures every target change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetsKey, reduceMotion, introDone]);

  useEffect(
    () => () => {
      slots.current.forEach(slot => {
        slot.running?.stop();
        slot.capRunning?.stop();
      });
    },
    [],
  );

  const capShadowOpacity = isDark ? 0.35 : 0.18;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          {rings.map((ring, i) => {
            const r = ringRadius(size, stroke, ringGap, i);
            // Gradient axis: start point (12 o'clock) → opposite point, in the
            // rotated frame, so colour 0 sits at the start and the wrap at 100%
            // has no seam.
            return (
              <React.Fragment key={ring.key}>
                <LinearGradient
                  id={`ring-${ring.key}-${uid}`}
                  gradientUnits="userSpaceOnUse"
                  x1={c + r}
                  y1={c}
                  x2={c - r}
                  y2={c}>
                  <Stop offset="0" stopColor={ring.colors[0]} />
                  <Stop offset="1" stopColor={ring.colors[1]} />
                </LinearGradient>
                <LinearGradient
                  id={`lap-${ring.key}-${uid}`}
                  gradientUnits="userSpaceOnUse"
                  x1={c + r}
                  y1={c}
                  x2={c - r}
                  y2={c}>
                  <Stop offset="0" stopColor={ring.lapColors[0]} />
                  <Stop offset="1" stopColor={ring.lapColors[1]} />
                </LinearGradient>
              </React.Fragment>
            );
          })}
        </Defs>
        <G rotation={-90} origin={`${c}, ${c}`}>
          {rings.map((ring, i) => {
            const r = ringRadius(size, stroke, ringGap, i);
            const C = circumference(r);
            const target = targets[i] ?? 0;
            const slot = slots.current[i];
            if (!slot) {
              return null;
            }
            const { lap1Offset, lap2Offset, lap2Opacity } = interpsFor(slot, C);
            const start = pointOnRing(c, r, 0);
            const headFrac = Math.min(target - 1, 0.999);
            const head = pointOnRing(c, r, headFrac);
            const shadowAt = pointOnRing(c, r, (headFrac + CAP_SHADOW_LEAD_DP / C) % 1);
            const headColor = mixHex(
              ring.lapColors[0],
              ring.lapColors[1],
              gradientWeightAt(headFrac),
            );
            return (
              <G key={ring.key}>
                <Circle
                  cx={c}
                  cy={c}
                  r={r}
                  fill="none"
                  stroke={ring.trackColor}
                  strokeWidth={stroke}
                />
                {target > 0 ? (
                  <>
                    {showGlow ? (
                      <AnimatedCircle
                        cx={c}
                        cy={c}
                        r={r}
                        fill="none"
                        stroke={ring.colors[1]}
                        strokeOpacity={t.ringGlowOpacity}
                        strokeWidth={stroke + 8}
                        strokeLinecap="round"
                        strokeDasharray={[C, C]}
                        strokeDashoffset={lap1Offset}
                      />
                    ) : null}
                    <AnimatedCircle
                      cx={c}
                      cy={c}
                      r={r}
                      fill="none"
                      stroke={`url(#ring-${ring.key}-${uid})`}
                      strokeWidth={stroke}
                      strokeLinecap="round"
                      strokeDasharray={[C, C]}
                      strokeDashoffset={lap1Offset}
                    />
                    <Circle cx={start.x} cy={start.y} r={stroke / 2} fill={ring.colors[0]} />
                  </>
                ) : null}
                {target > 1 && maxLaps === 2 ? (
                  <AnimatedCircle
                    cx={c}
                    cy={c}
                    r={r}
                    fill="none"
                    stroke={`url(#lap-${ring.key}-${uid})`}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={[C, C]}
                    strokeDashoffset={lap2Offset}
                    strokeOpacity={lap2Opacity}
                  />
                ) : null}
                {target > 1 && maxLaps === 2 ? (
                  <AnimatedG opacity={slot.cap}>
                    <Circle
                      cx={shadowAt.x}
                      cy={shadowAt.y}
                      r={stroke / 2}
                      fill="#000000"
                      fillOpacity={capShadowOpacity}
                    />
                    <Circle cx={head.x} cy={head.y} r={stroke / 2} fill={headColor} />
                  </AnimatedG>
                ) : null}
              </G>
            );
          })}
        </G>
      </Svg>
      {children ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

function sameRings(a: RingSpec[], b: RingSpec[]) {
  if (a === b) {
    return true;
  }
  if (a.length !== b.length) {
    return false;
  }
  return a.every((r, i) => {
    const o = b[i];
    return (
      o !== undefined &&
      r.key === o.key &&
      r.progress === o.progress &&
      r.trackColor === o.trackColor &&
      r.colors[0] === o.colors[0] &&
      r.colors[1] === o.colors[1] &&
      r.lapColors[0] === o.lapColors[0] &&
      r.lapColors[1] === o.lapColors[1]
    );
  });
}

export const ActivityRings = React.memo(ActivityRingsImpl, (a, b) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Props>;
  for (const k of keys) {
    if (k === 'rings') {
      if (!sameRings(a.rings, b.rings)) {
        return false;
      }
    } else if (a[k] !== b[k]) {
      return false;
    }
  }
  return true;
});

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

