import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { MailCheck } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { authTokens } from './authTokens';
import { makeAuthStyles, useAuthTheme } from './authTheme';
import { useReduceMotion } from './useReduceMotion';

// Material "directions_walk", same path as drawable/ic_app_logo.xml.
const WALK_PATH =
  'M13.5,5.5c1.1,0 2,-0.9 2,-2s-0.9,-2 -2,-2 -2,0.9 -2,2 0.9,2 2,2zM9.8,8.9L7,23h2.1l1.8,-8 2.1,2v6h2v-7.5l-2.1,-2 0.6,-3C14.8,12 16.8,13 19,13v-2c-1.9,0 -3.5,-1 -4.3,-2.4l-1,-1.6c-0.4,-0.6 -1,-1 -1.7,-1 -0.3,0 -0.5,0.1 -0.8,0.1L6,8.3V13h2V9.6l1.8,-0.7';

type BrandMarkProps = {
  size?: number;
  variant?: 'walk' | 'mail';
  breathing?: boolean;
  halo?: boolean;
  ripples?: boolean;
  /** Stops the ambient loops, e.g. while the screen is covered by another one. */
  paused?: boolean;
  testID?: string;
};

function pingPong(value: Animated.Value, halfMs: number) {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(value, {
        toValue: 1,
        duration: halfMs,
        easing: authTokens.motion.easeInOut,
        useNativeDriver: true,
      }),
      Animated.timing(value, {
        toValue: 0,
        duration: halfMs,
        easing: authTokens.motion.easeInOut,
        useNativeDriver: true,
      }),
    ]),
  );
}

function ripple(value: Animated.Value) {
  return Animated.loop(
    Animated.timing(value, {
      toValue: 1,
      duration: 1800,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }),
  );
}

/** The app logo tile (blue gradient + walking figure) with optional ambient loops. */
export const BrandMark = memo(function BrandMark({
  size = 96,
  variant = 'walk',
  breathing = false,
  halo = false,
  ripples = false,
  paused = false,
  testID,
}: BrandMarkProps) {
  const reduced = useReduceMotion();
  const a = useAuthTheme();
  const styles = useStyles();
  const enterScale = useRef(new Animated.Value(0.85)).current;
  const enterOpacity = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const haloV = useRef(new Animated.Value(0)).current;
  const ripple1 = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  // Entrance.
  useEffect(() => {
    let anim: Animated.CompositeAnimation;
    if (reduced) {
      enterScale.setValue(1);
      anim = Animated.timing(enterOpacity, {
        toValue: 1,
        duration: authTokens.motion.reducedFade,
        useNativeDriver: true,
      });
    } else {
      anim = Animated.parallel([
        Animated.spring(enterScale, {
          toValue: 1,
          ...authTokens.motion.springSoft,
          useNativeDriver: true,
        }),
        Animated.timing(enterOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]);
    }
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // Ambient loops; all off under reduced motion or while paused.
  useEffect(() => {
    const loops: Animated.CompositeAnimation[] = [];
    if (!reduced && !paused) {
      if (breathing) {
        loops.push(
          Animated.sequence([Animated.delay(600), pingPong(breath, 1200)]),
        );
      }
      if (halo) {
        loops.push(
          Animated.loop(
            Animated.sequence([
              Animated.timing(haloV, {
                toValue: 1,
                duration: 1800,
                easing: authTokens.motion.easeOut,
                useNativeDriver: true,
              }),
              Animated.delay(600),
            ]),
          ),
        );
      }
      if (ripples) {
        loops.push(ripple(ripple1));
        loops.push(Animated.sequence([Animated.delay(900), ripple(ripple2)]));
        loops.push(pingPong(float, 1200));
      }
    }
    loops.forEach(l => l.start());
    return () => {
      loops.forEach(l => l.stop());
      [breath, haloV, ripple1, ripple2, float].forEach(v => v.setValue(0));
    };
  }, [
    reduced,
    paused,
    breathing,
    halo,
    ripples,
    breath,
    haloV,
    ripple1,
    ripple2,
    float,
  ]);

  const radius = size * 0.28;
  const glowSize = size * 1.5;
  const glowOpacity = breathing
    ? breath.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] })
    : 0.5;

  const ringStyle = (
    v: Animated.Value,
    round: boolean,
    from: number,
    to: number,
    opacityFrom: number,
  ) => ({
    width: size,
    height: size,
    borderRadius: round ? size / 2 : radius,
    opacity: v.interpolate({
      inputRange: [0, 1],
      outputRange: [opacityFrom, 0],
    }),
    transform: [
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
    ],
  });

  return (
    <Animated.View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={variant === 'mail' ? 'Email sent' : 'WellSync'}
      style={[
        styles.root,
        { width: size, height: size },
        {
          opacity: enterOpacity,
          transform: [
            {
              translateY: float.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -6],
              }),
            },
            { scale: enterScale },
            {
              scale: breath.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.04],
              }),
            },
          ],
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            width: glowSize,
            height: glowSize,
            borderRadius: glowSize / 2,
            opacity: glowOpacity,
          },
        ]}
      />
      {halo ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, ringStyle(haloV, false, 1, 1.35, 0.35)]}
        />
      ) : null}
      {ripples ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.ring, ringStyle(ripple1, true, 1, 1.6, 0.5)]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.ring, ringStyle(ripple2, true, 1, 1.6, 0.5)]}
          />
        </>
      ) : null}
      {/* Static node: the shadow never sits on an animating view. */}
      <View style={[styles.shadow, { borderRadius: radius }]}>
        <LinearGradient
          colors={[...a.brandGradient]}
          locations={authTokens.brandLocations as unknown as number[]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.tile,
            { width: size, height: size, borderRadius: radius },
          ]}
        >
          <View
            pointerEvents="none"
            style={[styles.innerBorder, { borderRadius: radius }]}
          />
          {variant === 'mail' ? (
            <MailCheck size={size * 0.46} color="#FFFFFF" strokeWidth={2} />
          ) : (
            <Svg width={size * 0.52} height={size * 0.52} viewBox="0 0 24 24">
              <Path d={WALK_PATH} fill="#FFFFFF" />
            </Svg>
          )}
        </LinearGradient>
      </View>
    </Animated.View>
  );
});

const useStyles = makeAuthStyles(a => ({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    backgroundColor: a.brandGlow,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: a.brandLight,
  },
  shadow: a.brandShadow,
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  innerBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
}));
