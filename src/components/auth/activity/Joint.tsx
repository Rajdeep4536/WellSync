import React, { PropsWithChildren, memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

type AnimatedNum = Animated.AnimatedInterpolation<string | number> | number;

type JointProps = PropsWithChildren<{
  /** Pivot offset from the parent pivot. */
  x: number;
  y: number;
  rotate?: Animated.AnimatedInterpolation<string | number>;
  translateY?: AnimatedNum;
  opacity?: AnimatedNum;
}>;

/**
 * A 2x2 node whose centre is the pivot, so `rotate` spins children about it
 * with no translate-rotate-translate. Children are laid out around (1, 1).
 * Never clip here: Android overflow is visible by default.
 */
export function Joint({
  x,
  y,
  rotate,
  translateY,
  opacity,
  children,
}: JointProps) {
  const transform: (
    | { rotate: Animated.AnimatedInterpolation<string | number> }
    | { translateY: AnimatedNum }
  )[] = [];
  if (translateY !== undefined) {
    transform.push({ translateY });
  }
  if (rotate) {
    transform.push({ rotate });
  }
  return (
    <Animated.View
      collapsable={false}
      pointerEvents="none"
      style={[styles.joint, { left: x, top: y, opacity, transform } as object]}
    >
      {children}
    </Animated.View>
  );
}

type CapsuleProps = { w: number; L: number; color: string };

/** Rounded limb segment hanging down from its pivot; overhangs by w/2. */
export const Capsule = memo(function Capsule({ w, L, color }: CapsuleProps) {
  return (
    <View
      style={[
        styles.abs,
        {
          left: 1 - w / 2,
          top: 1 - w / 2,
          width: w,
          height: L + w,
          borderRadius: w / 2,
          backgroundColor: color,
        },
      ]}
    />
  );
});

const styles = StyleSheet.create({
  joint: {
    position: 'absolute',
    width: 2,
    height: 2,
  },
  abs: {
    position: 'absolute',
  },
});
