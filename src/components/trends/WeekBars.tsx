import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Line } from 'react-native-svg';

import { withAlpha } from '../activity/ringMath';
import { useReduceMotion } from '../auth/useReduceMotion';
import { useIntroDone } from '../../theme/introGate';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type WeekBarsProps = {
  values: number[];
  labels: string[];
  /** Bar drawn with the primary gradient. */
  highlightIndex: number;
  /** Dashed reference line (e.g. daily average). */
  average?: number;
  height?: number;
  /** Rise delay before the first bar (ms). */
  delay?: number;
  accessibilityLabel?: string;
};

const BAR_STAGGER = 55;

function Bar({
  fraction,
  trackHeight,
  highlighted,
  index,
  delay,
}: {
  fraction: number;
  trackHeight: number;
  highlighted: boolean;
  index: number;
  delay: number;
}) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const introDone = useIntroDone();
  const barHeight = fraction > 0 ? Math.max(6, fraction * trackHeight) : 0;
  // Bar slides up from below the clipped track (native transform).
  const rise = useRef(new Animated.Value(trackHeight)).current;
  const started = useRef(false);

  useEffect(() => {
    if (reduceMotion) {
      rise.setValue(0);
      return;
    }
    if (!introDone) {
      return;
    }
    const first = !started.current;
    started.current = true;
    if (first) {
      rise.setValue(barHeight);
    }
    const anim = Animated.spring(rise, {
      toValue: 0,
      delay: first ? delay + index * BAR_STAGGER : 0,
      damping: 16,
      stiffness: 140,
      mass: 0.9,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [barHeight, delay, index, introDone, reduceMotion, rise]);

  const restColor = withAlpha(t.primary, isDark ? 0.32 : 0.22);

  return (
    <View style={[styles.track, { height: trackHeight }]}>
      {barHeight > 0 ? (
        <Animated.View
          style={[styles.barWrap, { height: barHeight, transform: [{ translateY: rise }] }]}>
          {highlighted ? (
            <LinearGradient
              colors={[t.primaryGradient[0], t.primaryGradient[1]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: restColor }]} />
          )}
        </Animated.View>
      ) : null}
    </View>
  );
}

const TAG_GUTTER = 34;
const GUIDE_H = 16;

/** Seven-day bar chart with staggered spring rise and an average guide. */
export function WeekBars({
  values,
  labels,
  highlightIndex,
  average,
  height = 128,
  delay = 0,
  accessibilityLabel,
}: WeekBarsProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const introDone = useIntroDone();
  const guideOpacity = useRef(new Animated.Value(0)).current;

  const max = useMemo(
    () => Math.max(...values, average ?? 0, 1) * 1.08,
    [values, average],
  );
  const avgBottom = average && average > 0 ? (average / max) * height : null;

  useEffect(() => {
    if (reduceMotion) {
      guideOpacity.setValue(1);
      return;
    }
    if (!introDone) {
      return;
    }
    Animated.timing(guideOpacity, {
      toValue: 1,
      duration: 400,
      delay: delay + values.length * BAR_STAGGER + 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [delay, guideOpacity, introDone, reduceMotion, values.length]);

  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <View style={[styles.plot, { height }]}>
        <View style={styles.columns}>
          {values.map((value, i) => (
            <View key={`${labels[i] ?? ''}-${i}`} style={styles.column}>
              <Bar
                fraction={value / max}
                trackHeight={height}
                highlighted={i === highlightIndex && value > 0}
                index={i}
                delay={delay}
              />
            </View>
          ))}
        </View>
        {avgBottom !== null ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.guide, { bottom: avgBottom - GUIDE_H / 2, opacity: guideOpacity }]}>
            <View style={styles.guideLine}>
              <Svg width="100%" height={2}>
                <Line
                  x1="0"
                  y1="1"
                  x2="100%"
                  y2="1"
                  stroke={t.textTertiary}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
              </Svg>
            </View>
            <View style={styles.guideTag}>
              <Text style={styles.guideText}>avg</Text>
            </View>
          </Animated.View>
        ) : null}
      </View>
      <View style={styles.labels}>
        {labels.map((label, i) => (
          <Text
            key={`${label}-${i}`}
            style={[styles.label, i === highlightIndex && styles.labelActive]}
            numberOfLines={1}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  plot: {
    justifyContent: 'flex-end',
  },
  columns: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    // Gutter for the "avg" tag so it never sits on top of a bar.
    right: TAG_GUTTER,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  track: {
    width: '100%',
    maxWidth: 30,
    borderRadius: 10,
    backgroundColor: t.surface2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barWrap: {
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
  },
  guide: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: GUIDE_H,
    flexDirection: 'row',
    alignItems: 'center',
  },
  guideLine: {
    flex: 1,
  },
  guideTag: {
    marginLeft: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: t.surface3,
  },
  guideText: {
    ...typeScale.caption,
    fontSize: 10,
    lineHeight: 14,
    color: t.textSecondary,
  },
  labels: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    paddingRight: TAG_GUTTER,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    ...typeScale.caption,
    color: t.textTertiary,
  },
  labelActive: {
    color: t.primaryText,
    fontWeight: '700',
  },
}));
