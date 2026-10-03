import React, { PropsWithChildren, useEffect, useId, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { clamp, withAlpha } from '../activity/ringMath';
import { useReduceMotion } from '../auth/useReduceMotion';
import { useAppTheme } from '../../theme/ThemeProvider';
import { motion, type GradientPair } from '../../theme/tokens';

type WaterOrbProps = PropsWithChildren<{
  /** Fill level, 0..1 (clamped). */
  progress: number;
  size: number;
  /** Water gradient (#RRGGBB pair), e.g. t.rings.water.colors. */
  colors: GradientPair;
}>;

const FRONT_LOOP_MS = 3600;
const BACK_LOOP_MS = 5600;

/** Sine wave across `width` (period = `period`), closed down to `height`. */
function wavePath(width: number, period: number, amp: number, height: number, phase: number) {
  const step = 4;
  let d = `M0 ${(amp + amp * Math.sin(phase)).toFixed(2)}`;
  for (let x = step; x <= width; x += step) {
    const y = amp + amp * Math.sin((2 * Math.PI * x) / period + phase);
    d += ` L${x} ${y.toFixed(2)}`;
  }
  return `${d} L${width} ${height} L0 ${height} Z`;
}

/**
 * Round "glass" that fills with animated water to `progress`. Two waves
 * drift in opposite directions (native-driver loops); the level eases to
 * the new value on change. Reduced motion: static waves, instant level.
 * Children are centred on top (value text).
 */
export function WaterOrb({ progress, size, colors, children }: WaterOrbProps) {
  const { isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const rawId = useId();
  const gradId = `orb${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const amp = Math.max(4, Math.round(size * 0.035));
  const waveHeight = size + amp * 2;
  const target = size * (1 - clamp(progress, 0, 1)) - amp;

  const level = useRef(new Animated.Value(size - amp)).current;
  const front = useRef(new Animated.Value(0)).current;
  const back = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      level.setValue(target);
      return;
    }
    const anim = Animated.timing(level, {
      toValue: target,
      duration: motion.ringFill,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [level, reduceMotion, target]);

  useEffect(() => {
    front.setValue(0);
    back.setValue(0);
    if (reduceMotion) {
      return;
    }
    const a = Animated.loop(
      Animated.timing(front, {
        toValue: 1,
        duration: FRONT_LOOP_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const b = Animated.loop(
      Animated.timing(back, {
        toValue: 1,
        duration: BACK_LOOP_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [back, front, reduceMotion]);

  const frontX = front.interpolate({ inputRange: [0, 1], outputRange: [0, -size] });
  const backX = back.interpolate({ inputRange: [0, 1], outputRange: [-size, 0] });

  const frontPath = useMemo(
    () => wavePath(size * 2, size, amp, waveHeight, 0),
    [amp, size, waveHeight],
  );
  const backPath = useMemo(
    () => wavePath(size * 2, size, amp * 0.8, waveHeight, Math.PI * 0.7),
    [amp, size, waveHeight],
  );

  const [c0, c1] = colors;
  const layer = { width: size * 2, height: waveHeight };

  return (
    <View
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: withAlpha(c0, isDark ? 0.1 : 0.06),
          borderColor: withAlpha(c0, isDark ? 0.24 : 0.16),
        },
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.layer, layer, { transform: [{ translateY: level }, { translateX: backX }] }]}>
        <Svg width={layer.width} height={layer.height}>
          <Path d={backPath} fill={withAlpha(c1, isDark ? 0.3 : 0.22)} />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.layer, layer, { transform: [{ translateY: level }, { translateX: frontX }] }]}>
        <Svg width={layer.width} height={layer.height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c1} stopOpacity={isDark ? 0.55 : 0.42} />
              <Stop offset="1" stopColor={c0} stopOpacity={isDark ? 0.8 : 0.62} />
            </LinearGradient>
          </Defs>
          <Path d={frontPath} fill={`url(#${gradId})`} />
        </Svg>
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
