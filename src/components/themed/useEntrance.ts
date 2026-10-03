import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

import { useIntroDone } from '../../theme/introGate';
import { motion } from '../../theme/tokens';

/**
 * One-shot entrance (fade + rise) for themed cards. Staggered by `index`
 * (capped at motion.entrance.maxIndex). Under reduced motion it only fades.
 */
export function useEntrance(index = 0, reduceMotion = false) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(
    new Animated.Value(reduceMotion ? 0 : motion.entrance.fromY),
  ).current;
  const introDone = useIntroDone();
  const started = useRef(false);

  useEffect(
    () => () => {
      opacity.stopAnimation();
      translateY.stopAnimation();
    },
    [opacity, translateY],
  );

  useEffect(() => {
    // Wait until the launch splash is gone so the stagger is actually seen.
    if (!introDone || started.current) {
      return;
    }
    started.current = true;
    const { duration, stepMs, maxIndex, spring } = motion.entrance;
    if (reduceMotion) {
      translateY.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }).start();
      return;
    }
    const delay = Math.min(Math.max(0, index), maxIndex) * stepMs;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        ...spring,
        useNativeDriver: true,
      }),
    ]).start();
    // Runs once, as soon as the intro gate opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone]);

  return { opacity, transform: [{ translateY }] };
}
