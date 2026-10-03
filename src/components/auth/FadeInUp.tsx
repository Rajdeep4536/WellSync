import React, { PropsWithChildren, useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewProps, ViewStyle } from 'react-native';

import { authTokens } from './authTokens';
import { useReduceMotion } from './useReduceMotion';

type FadeInUpProps = PropsWithChildren<{
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: ViewProps['pointerEvents'];
}>;

/** Entrance wrapper: fades in and springs up. Opacity-only under reduced motion. */
export function FadeInUp({
  delay = 0,
  distance = 12,
  duration = authTokens.motion.enter,
  style,
  pointerEvents,
  children,
}: FadeInUpProps) {
  const reduced = useReduceMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    let anim: Animated.CompositeAnimation;
    if (reduced) {
      translateY.setValue(0);
      anim = Animated.timing(opacity, {
        toValue: 1,
        duration: authTokens.motion.reducedFade,
        useNativeDriver: true,
      });
    } else {
      anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          delay,
          easing: authTokens.motion.easeOut,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 18,
          stiffness: 220,
          delay,
          useNativeDriver: true,
        }),
      ]);
    }
    anim.start();
    return () => anim.stop();
    // Entrance runs once; a later reduce-motion change only snaps the offset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <Animated.View
      pointerEvents={pointerEvents}
      style={[style, { opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}
