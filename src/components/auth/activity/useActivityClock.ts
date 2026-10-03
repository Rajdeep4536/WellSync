import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import {
  CYCLE_MS,
  DEG_TRACKS,
  INPUT,
  PoseKey,
  STATIC_T,
  TRACKS,
  isRotKey,
} from './activityTimeline';

type ClockOptions = { running: boolean; reduced: boolean };

/**
 * One native-driven 0..1 clock for the whole hero (figure, badges, chips).
 * Reduced motion parks it on STATIC_T; when not running the frame freezes.
 * Each (re)start resumes from the current frame, so refocusing never snaps.
 */
export function useActivityClock({
  running,
  reduced,
}: ClockOptions): Animated.Value {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      t.stopAnimation();
      t.setValue(STATIC_T);
      return;
    }
    if (!running) {
      t.stopAnimation();
      return;
    }
    // Resume from the frozen frame (no snap when the screen refocuses or
    // reduce motion is turned off): finish the current cycle, then loop.
    let cancelled = false;
    let loop: Animated.CompositeAnimation | null = null;
    let first: Animated.CompositeAnimation | null = null;
    t.stopAnimation(v => {
      if (cancelled) {
        return;
      }
      const from = v >= 0 && v < 1 ? v : 0;
      t.setValue(from);
      first = Animated.timing(t, {
        toValue: 1,
        duration: Math.max(1, (1 - from) * CYCLE_MS),
        easing: Easing.linear,
        useNativeDriver: true,
      });
      first.start(({ finished }) => {
        if (!finished || cancelled) {
          return;
        }
        t.setValue(0);
        loop = Animated.loop(
          Animated.timing(t, {
            toValue: 1,
            duration: CYCLE_MS,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );
        loop.start();
      });
    });
    return () => {
      cancelled = true;
      first?.stop();
      loop?.stop();
    };
  }, [running, reduced, t]);

  useEffect(() => () => t.stopAnimation(), [t]);

  return t;
}

export type Track = Animated.AnimatedInterpolation<string | number>;

/** Maps the clock through a precomputed pose track (rotations as `deg`). */
export function trackOf(t: Animated.Value, key: PoseKey): Track {
  return t.interpolate({
    inputRange: INPUT,
    outputRange: isRotKey(key) ? DEG_TRACKS[key] : TRACKS[key],
    extrapolate: 'clamp',
  });
}
