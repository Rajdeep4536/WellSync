import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { AuthStatusBar } from '../components/auth/AuthStatusBar';
import { makeAuthStyles, useAuthTheme } from '../components/auth/authTheme';

type SplashScreenProps = {
  ready: boolean;
  onFinish: () => void;
};

export function SplashScreen({ ready, onFinish }: SplashScreenProps) {
  const [introDone, setIntroDone] = useState(false);
  const a = useAuthTheme();
  const styles = useStyles();
  const hasFinishedRef = useRef(false);

  const rootOpacity = useRef(new Animated.Value(1)).current;
  const timeline = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(timeline, {
      toValue: 1,
      duration: 1450,
      easing: Easing.bezier(0.16, 0.84, 0.24, 1),
      useNativeDriver: true,
    }).start();
    Animated.timing(progress, {
      toValue: 1,
      duration: 1250,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      setIntroDone(true);
    }, 1280);

    return () => clearTimeout(timer);
  }, [progress, timeline]);

  useEffect(() => {
    if (!ready || !introDone || hasFinishedRef.current) {
      return;
    }
    hasFinishedRef.current = true;
    Animated.timing(rootOpacity, {
      toValue: 0,
      duration: 220,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onFinish();
      }
    });
  }, [introDone, onFinish, ready, rootOpacity]);

  const bgOpacity = timeline.interpolate({
    inputRange: [0, 0.15],
    outputRange: [0.85, 1],
    extrapolate: 'clamp',
  });
  const logoScale = timeline.interpolate({
    inputRange: [0, 0.58],
    outputRange: [0.8, 1],
    extrapolate: 'clamp',
  });
  const logoTranslateY = timeline.interpolate({
    inputRange: [0, 0.58],
    outputRange: [14, 0],
    extrapolate: 'clamp',
  });
  const glowOpacity = timeline.interpolate({
    inputRange: [0, 0.25, 0.6, 1],
    outputRange: [0.12, 0.28, 0.32, 0.2].map(v => v * a.splashGlowOpacity),
    extrapolate: 'clamp',
  });
  const glowScale = timeline.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0.88, 1.02, 1.06],
    extrapolate: 'clamp',
  });
  const textOpacity = timeline.interpolate({
    inputRange: [0.48, 0.78],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const textTranslateY = timeline.interpolate({
    inputRange: [0.48, 0.78],
    outputRange: [12, 0],
    extrapolate: 'clamp',
  });
  const loaderOpacity = timeline.interpolate({
    inputRange: [0.62, 0.8],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const loaderWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 150],
    extrapolate: 'clamp',
  });
  const shimmerOpacity = progress.interpolate({
    inputRange: [0.08, 0.4, 1],
    outputRange: [0, 0.22, 0.08],
    extrapolate: 'clamp',
  });
  const shimmerTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-52, 150],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={[styles.root, { opacity: rootOpacity }]}>
      <AuthStatusBar backgroundColor={a.isDark ? undefined : a.splashBg} />
      <Animated.View style={[styles.fill, { opacity: bgOpacity }]}>
        <LinearGradient
          colors={[...a.splashGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fill}
        />
      </Animated.View>

      <View style={styles.center}>
        {a.isDark ? (
          // Dark: unchanged approved placement (centred on the whole column).
          <Animated.View
            style={[
              styles.logoGlow,
              { opacity: glowOpacity, transform: [{ scale: glowScale }] },
            ]}
          />
        ) : null}
        <View style={styles.logoStage}>
          {a.isDark ? null : (
            // Light: soft brand halo centred behind the logo.
            <Animated.View
              pointerEvents="none"
              style={[
                styles.logoHalo,
                { opacity: glowOpacity, transform: [{ scale: glowScale }] },
              ]}
            />
          )}
          <Animated.View
            style={[
              styles.logoShell,
              {
                transform: [
                  { scale: logoScale },
                  { translateY: logoTranslateY },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['#FF7A18', '#F94144']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGradient}
            >
              <View style={styles.logoCore}>
                <Text style={styles.heart}>❤</Text>
                <View style={styles.pulseRow}>
                  <View style={styles.pulseStart} />
                  <View style={styles.pulsePeak} />
                  <View style={styles.pulseEnd} />
                </View>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.copyWrap,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.title}>WellSync</Text>
          <Text style={styles.subtitle}>
            Sync your health. Simplify your life.
          </Text>
        </Animated.View>

        <Animated.View style={[styles.loaderTrack, { opacity: loaderOpacity }]}>
          <Animated.View style={[styles.loaderFill, { width: loaderWidth }]} />
          <Animated.View
            style={[
              styles.loaderShimmer,
              {
                opacity: shimmerOpacity,
                transform: [{ translateX: shimmerTranslateX }],
              },
            ]}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const useStyles = makeAuthStyles(a => ({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
    backgroundColor: a.splashBg,
    elevation: 30,
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoGlow: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: '#F94144',
    // Keep a very light glow to avoid frame drops on lower-end devices.
    shadowColor: '#FF6A30',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 2,
  },
  logoStage: {
    // Carries the shell's original bottom margin so dark layout is unchanged.
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoHalo: {
    position: 'absolute',
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: '#F94144',
  },
  logoShell: {
    width: 122,
    height: 122,
    borderRadius: 61,
    overflow: 'hidden',
  },
  logoGradient: {
    flex: 1,
    padding: 2,
    borderRadius: 61,
  },
  logoCore: {
    flex: 1,
    borderRadius: 59,
    backgroundColor: a.splashLogoCore,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  heart: {
    fontSize: 34,
    lineHeight: 38,
    color: '#FF6A55',
  },
  pulseRow: {
    width: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pulseStart: {
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FF885C',
  },
  pulsePeak: {
    width: 16,
    height: 10,
    borderRadius: 2,
    backgroundColor: '#F94144',
    transform: [{ rotate: '-18deg' }],
  },
  pulseEnd: {
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FF885C',
  },
  copyWrap: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: a.splashTitle,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  subtitle: {
    color: a.splashSubtitle,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  loaderTrack: {
    width: 150,
    height: 4,
    borderRadius: 999,
    backgroundColor: a.splashTrack,
    marginTop: 30,
    overflow: 'hidden',
  },
  loaderFill: {
    width: 0,
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F97316',
  },
  loaderShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -52,
    width: 52,
    backgroundColor: '#FFFFFF55',
    borderRadius: 999,
  },
}));
