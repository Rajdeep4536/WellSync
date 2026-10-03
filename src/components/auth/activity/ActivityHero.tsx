import { Droplets, Flame, Footprints } from 'lucide-react-native';
import React, { ReactNode, memo, useMemo } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useAuthLayout } from '../AuthLayout';
import { authTokens } from '../authTokens';
import { makeAuthStyles, useAuthTheme } from '../authTheme';
import { ActivityFigure, FigureTracks } from './ActivityFigure';
import { POSE_KEYS } from './activityTimeline';
import { Track, trackOf } from './useActivityClock';

const BOX_W = 232;
const BOX_H = 208;
const BADGE = { x: 182, y: 40, d: 36 };
const DASH_PERIOD = 36;
/** Dash periods per clock cycle: 27 x 36dp / 10.8s = 90dp/s. */
const DASH_LOOPS = 27;

const SPEED_LINES = [
  { left: 46, top: 66, width: 28 },
  { left: 52, top: 82, width: 32 },
  { left: 44, top: 98, width: 22 },
];

type Piece = {
  dx: number;
  dy: number;
  shape: 'rect' | 'dot';
  spin: number;
};
/** Colours come from AuthColors.confetti (same index). */
const CONFETTI: Piece[] = [
  { dx: -46, dy: -22, shape: 'rect', spin: 220 },
  { dx: -28, dy: -32, shape: 'dot', spin: -180 },
  { dx: -6, dy: -34, shape: 'rect', spin: -260 },
  { dx: 18, dy: -30, shape: 'dot', spin: 160 },
  { dx: 30, dy: -12, shape: 'rect', spin: -220 },
  { dx: 26, dy: 16, shape: 'dot', spin: 180 },
];

function Badge({
  b,
  border,
  children,
}: {
  b: Track;
  border: string;
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <Animated.View
      collapsable={false}
      pointerEvents="none"
      style={[
        styles.badge,
        {
          borderColor: border,
          opacity: b.interpolate({
            inputRange: [0, 0.35, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              translateY: b.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 0],
              }),
            },
            {
              scale: b.interpolate({
                inputRange: [0, 0.6, 1],
                outputRange: [0.4, 1.12, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * "Living logo" stage for the Welcome screen: the brand disc with a jointed
 * figure that runs, drinks water and celebrates a streak, all driven by one
 * native clock (see useActivityClock). Must render inside AuthLayout.
 */
export const ActivityHero = memo(function ActivityHero({
  clock,
}: {
  clock: Animated.Value;
}) {
  const { compact } = useAuthLayout();
  const a = useAuthTheme();
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const base = compact ? 0.54 : height >= 820 ? 1.1 : 1.0;
  const gutter = width >= 768 ? 24 : authTokens.size.gutter;
  const s = Math.min(base, (width - 2 * gutter) / BOX_W);

  const k = useMemo(
    () =>
      Object.fromEntries(
        POSE_KEYS.map(key => [key, trackOf(clock, key)]),
      ) as FigureTracks,
    [clock],
  );

  const dashX = useMemo(
    () =>
      Animated.modulo(Animated.multiply(clock, DASH_LOOPS), 1).interpolate({
        inputRange: [0, 1],
        outputRange: [0, -DASH_PERIOD],
      }),
    [clock],
  );

  const burst = k.burst;
  const confetti = k.confetti;

  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Illustration of a person running, drinking water and celebrating a streak"
      style={[styles.stage, { width: BOX_W * s, height: BOX_H * s }]}
    >
      <View
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.box,
          {
            left: (BOX_W * s - BOX_W) / 2,
            top: (BOX_H * s - BOX_H) / 2,
            transform: [{ scale: s }],
          },
        ]}
      >
        {/* 1. Brand disc (static) */}
        <View style={styles.disc}>
          <LinearGradient
            colors={[...a.brandGradient]}
            locations={authTokens.brandLocations as unknown as number[]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.discFill}
          />
          <View style={styles.discBorder} />
        </View>
        <View style={styles.ground} />

        {/* 2. Run FX */}
        <Animated.View
          collapsable={false}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: k.runFx }]}
        >
          {SPEED_LINES.map(l => (
            <View key={l.top} style={[styles.speedLine, l]} />
          ))}
          <View style={styles.groundClip}>
            <Animated.View
              collapsable={false}
              style={[styles.dashRow, { transform: [{ translateX: dashX }] }]}
            >
              {[0, 1, 2, 3, 4, 5].map(i => (
                <View key={i} style={styles.dash} />
              ))}
            </Animated.View>
          </View>
        </Animated.View>

        {/* 3. Foot shadow */}
        <Animated.View
          collapsable={false}
          style={[styles.shadow, { transform: [{ scaleX: k.shadowSX }] }]}
        />

        {/* 4. Figure */}
        <ActivityFigure tracks={k} />

        {/* 5-6. Badges (burst ring sits under the flame badge) */}
        <Badge b={k.stepBadge} border={a.badgeBorder.steps}>
          <Footprints size={18} color={a.badgeIcon.steps} />
        </Badge>
        <Badge b={k.waterBadge} border={a.badgeBorder.water}>
          <Droplets size={18} color={a.badgeIcon.water} />
        </Badge>
        <Animated.View
          collapsable={false}
          pointerEvents="none"
          style={[
            styles.ring,
            {
              opacity: k.burstOp,
              transform: [
                {
                  scale: burst.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1.9],
                  }),
                },
              ],
            },
          ]}
        />
        <Badge b={k.flameBadge} border={a.badgeBorder.flame}>
          <Flame
            size={18}
            color={a.badgeIcon.flame}
            fill={a.badgeIcon.flameFill}
          />
        </Badge>

        {/* 7. Confetti */}
        {CONFETTI.map((c, i) => (
          <Animated.View
            key={i}
            collapsable={false}
            pointerEvents="none"
            style={[
              c.shape === 'rect' ? styles.rect : styles.dot,
              {
                backgroundColor: a.confetti[i],
                opacity: k.confettiOp,
                transform: [
                  {
                    translateX: confetti.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0, c.dx, 1.1 * c.dx],
                    }),
                  },
                  {
                    translateY: confetti.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0, c.dy, c.dy + 14],
                    }),
                  },
                  {
                    rotate: confetti.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', `${c.spin}deg`],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
});

const DISC = 196;

const useStyles = makeAuthStyles(a => ({
  stage: {
    alignSelf: 'center',
  },
  box: {
    position: 'absolute',
    width: BOX_W,
    height: BOX_H,
  },
  disc: {
    position: 'absolute',
    left: 18,
    top: 4,
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    backgroundColor: a.brandSolid,
    ...a.discShadow,
  },
  discFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DISC / 2,
  },
  discBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DISC / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  ground: {
    position: 'absolute',
    left: 41,
    top: 160,
    width: 150,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  speedLine: {
    position: 'absolute',
    height: 2.5,
    borderRadius: 1.25,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  groundClip: {
    position: 'absolute',
    left: 41,
    top: 163,
    width: 150,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  dashRow: {
    flexDirection: 'row',
  },
  dash: {
    width: 14,
    height: 3,
    borderRadius: 1.5,
    marginRight: DASH_PERIOD - 14,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  shadow: {
    position: 'absolute',
    left: 92,
    top: 158,
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(22,30,168,0.55)',
  },
  badge: {
    position: 'absolute',
    left: BADGE.x - BADGE.d / 2,
    top: BADGE.y - BADGE.d / 2,
    width: BADGE.d,
    height: BADGE.d,
    borderRadius: BADGE.d / 2,
    borderWidth: 1,
    backgroundColor: a.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    left: BADGE.x - BADGE.d / 2,
    top: BADGE.y - BADGE.d / 2,
    width: BADGE.d,
    height: BADGE.d,
    borderRadius: BADGE.d / 2,
    borderWidth: 2,
    borderColor: a.primaryIcon,
  },
  rect: {
    position: 'absolute',
    left: BADGE.x - 3.5,
    top: BADGE.y - 1.5,
    width: 7,
    height: 3,
    borderRadius: 1.5,
  },
  dot: {
    position: 'absolute',
    left: BADGE.x - 2.5,
    top: BADGE.y - 2.5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
}));
