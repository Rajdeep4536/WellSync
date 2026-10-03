import React, { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { authTokens, type AuthAmbientVariant } from './authTokens';
import { useAuthTheme } from './authTheme';
import { useReduceMotion } from './useReduceMotion';

type AmbientVariant = AuthAmbientVariant;

type AmbientBackgroundProps = {
  variant: AmbientVariant;
  /** Stops the drift loops, e.g. while the screen is covered by another one. */
  paused?: boolean;
};

const DRIFT_MS = 6000;
const RED_START_DELAY = 1500;

type OrbProps = {
  id: string;
  color: string;
  size: number;
  stopOpacity: number;
};

/** Radial-gradient disc. Rendered once; only its wrapper animates. */
const Orb = memo(function Orb({ id, color, size, stopOpacity }: OrbProps) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={stopOpacity} />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id})`} />
    </Svg>
  );
});

function driftLoop(value: Animated.Value) {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: 1,
        duration: DRIFT_MS,
        easing: authTokens.motion.easeInOut,
        useNativeDriver: true,
      }),
      Animated.timing(value, {
        toValue: 0,
        duration: DRIFT_MS,
        easing: authTokens.motion.easeInOut,
        useNativeDriver: true,
      }),
    ]),
  );
}

/** Two slowly drifting brand-coloured glows behind the auth content. Decorative only. */
export const AmbientBackground = memo(function AmbientBackground({
  variant,
  paused = false,
}: AmbientBackgroundProps) {
  const reduced = useReduceMotion();
  const a = useAuthTheme();
  const mount = useRef(new Animated.Value(0)).current;
  const blue = useRef(new Animated.Value(0)).current;
  const red = useRef(new Animated.Value(0)).current;

  const isHero = variant === 'hero';
  const blueSize = isHero ? 340 : 260;
  const redSize = isHero ? 260 : 200;
  const blueOpacity = a.ambientOpacity[variant];
  const redOpacity = blueOpacity * a.ambientRedRatio;

  useEffect(() => {
    const anim = Animated.timing(mount, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [mount]);

  useEffect(() => {
    if (reduced || paused) {
      if (reduced) {
        blue.setValue(0);
        red.setValue(0);
      }
      return;
    }
    const blueLoop = driftLoop(blue);
    const redLoop = Animated.sequence([
      Animated.delay(RED_START_DELAY),
      driftLoop(red),
    ]);
    blueLoop.start();
    redLoop.start();
    return () => {
      blueLoop.stop();
      redLoop.stop();
    };
  }, [reduced, paused, blue, red]);

  const fade = (v: Animated.Value) =>
    v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] });

  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, styles.root, { opacity: mount }]}
    >
      {/* Layers on the orbs only: their content is static, just transform/opacity change. */}
      <Animated.View
        renderToHardwareTextureAndroid
        style={[
          styles.orb,
          styles.blueOrb,
          { width: blueSize, height: blueSize },
          {
            opacity: fade(blue),
            transform: [
              {
                translateY: blue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -14],
                }),
              },
              {
                translateX: blue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -8],
                }),
              },
            ],
          },
        ]}
      >
        <Orb
          id="orbBlue"
          color={a.ambientBlue}
          size={blueSize}
          stopOpacity={blueOpacity}
        />
      </Animated.View>
      <Animated.View
        renderToHardwareTextureAndroid
        style={[
          styles.orb,
          styles.redOrb,
          { width: redSize, height: redSize },
          {
            opacity: fade(red),
            transform: [
              {
                translateY: red.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 12],
                }),
              },
              {
                translateX: red.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 8],
                }),
              },
            ],
          },
        ]}
      >
        <Orb
          id="orbRed"
          color={a.ambientRed}
          size={redSize}
          stopOpacity={redOpacity}
        />
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
  },
  blueOrb: {
    top: -120,
    right: -110,
  },
  redOrb: {
    bottom: 40,
    left: -120,
  },
});

export type { AmbientVariant };
