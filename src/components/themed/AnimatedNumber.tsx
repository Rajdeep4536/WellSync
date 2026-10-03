import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, Text, TextStyle } from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { useIntroDone } from '../../theme/introGate';
import { motion } from '../../theme/tokens';

type AnimatedNumberProps = {
  value: number;
  format?: (n: number) => string;
  /** Mount count-up duration (ms). */
  duration?: number;
  delay?: number;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

const defaultFormat = (n: number) => String(n);

/**
 * Counts up 0 → value on mount, then current → value on updates. Re-renders
 * only when the rounded value changes. For decimals pass value * 10 and
 * divide inside `format`.
 */
export function AnimatedNumber({
  value,
  format = defaultFormat,
  duration = motion.countUp,
  delay = 0,
  style,
  numberOfLines,
}: AnimatedNumberProps) {
  const reduceMotion = useReduceMotion();
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  const lastShown = useRef(0);
  const hasRun = useRef(false);
  const introDone = useIntroDone();

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => {
      const rounded = Math.round(v);
      if (rounded !== lastShown.current) {
        lastShown.current = rounded;
        setShown(rounded);
      }
    });
    return () => {
      anim.removeListener(id);
      anim.stopAnimation();
    };
  }, [anim]);

  useEffect(() => {
    if (reduceMotion) {
      anim.stopAnimation();
      anim.setValue(value);
      hasRun.current = true;
      return;
    }
    if (!introDone) {
      // Count up once the launch splash is gone (see introGate).
      return;
    }
    const first = !hasRun.current;
    hasRun.current = true;
    anim.stopAnimation();
    Animated.timing(anim, {
      toValue: value,
      duration: first ? duration : motion.countUpUpdate,
      delay: first ? delay : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, delay, duration, reduceMotion, value, introDone]);

  const display = reduceMotion ? Math.round(value) : shown;

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {format(display)}
    </Text>
  );
}
