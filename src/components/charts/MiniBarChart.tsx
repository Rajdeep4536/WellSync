import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useReduceMotion } from '../auth/useReduceMotion';
import { theme } from '../../theme';

type MiniBarChartProps = {
  data: number[];
  labels: string[];
  /** Day index that represents "today" — rendered as a red vertical bar. */
  highlightIndex?: number;
  /**
   * A day reaching this ratio of the strip's max is considered "goal met"
   * and rendered as a green dot. Everything else is a grey dot.
   */
  goalMetThreshold?: number;
  /** Colour of the muted (goal not met) dots. */
  barColor?: string;
  /** Gradient for goal-met dots. */
  goalColors?: [string, string];
  /** Gradient for today's bar. */
  highlightColors?: [string, string];
  /** Colour of the day labels. */
  labelColor?: string;
  /** Text colour for today's / goal-met labels. */
  labelActiveColor?: string;
};

const SLOT_HEIGHT = 22;
const STAGGER_MS = 40;

function GrowIn({
  index,
  height,
  children,
}: React.PropsWithChildren<{ index: number; height: number }>) {
  const reduceMotion = useReduceMotion();
  const grow = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      grow.setValue(1);
      return;
    }
    Animated.spring(grow, {
      toValue: 1,
      delay: 200 + index * STAGGER_MS,
      damping: 14,
      stiffness: 180,
      useNativeDriver: true,
    }).start();
  }, [grow, index, reduceMotion]);

  // Scale from the bottom edge: shift down by the collapsed half-height.
  const translateY = grow.interpolate({
    inputRange: [0, 1],
    outputRange: [height / 2, 0],
  });

  return (
    <Animated.View style={{ transform: [{ translateY }, { scaleY: grow }] }}>
      {children}
    </Animated.View>
  );
}

/**
 * Matches the reference Home screen: a row of seven columns, one per day.
 *   - Today (highlightIndex): tall red vertical bar + red label.
 *   - Goal-met days: filled green dot.
 *   - Other days: hollow grey dot.
 */
export function MiniBarChart({
  data,
  labels,
  highlightIndex,
  goalMetThreshold = 0.55,
  barColor = theme.palette.surfaceSoft,
  goalColors = [theme.palette.success, theme.palette.success],
  highlightColors = [theme.palette.primary, theme.palette.primary],
  labelColor = theme.palette.textMuted,
  labelActiveColor = theme.palette.text,
}: MiniBarChartProps) {
  const max = Math.max(...data, 1);

  return (
    <View style={styles.container}>
      {data.map((value, index) => {
        const isToday = highlightIndex === index;
        const ratio = Math.min(1, Math.max(0, value / max));
        const isGoalMet = !isToday && ratio >= goalMetThreshold;

        return (
          <View key={`${labels[index]}-${index}`} style={styles.column}>
            <View style={styles.indicatorSlot}>
              <GrowIn index={index} height={isToday ? SLOT_HEIGHT : 14}>
                {isToday ? (
                  <LinearGradient colors={highlightColors} style={styles.todayBar} />
                ) : isGoalMet ? (
                  <LinearGradient colors={goalColors} style={styles.dot} />
                ) : (
                  <View style={[styles.dot, styles.dotMuted, { backgroundColor: barColor }]} />
                )}
              </GrowIn>
            </View>
            <Text
              style={[
                styles.label,
                { color: labelColor },
                isToday
                  ? [styles.labelStrong, { color: highlightColors[0] }]
                  : isGoalMet
                    ? [styles.labelStrong, { color: labelActiveColor }]
                    : null,
              ]}>
              {labels[index]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  indicatorSlot: {
    // Fixed height keeps the dots and the today-bar sharing the same baseline,
    // so the letter labels stay horizontally aligned across all seven columns.
    height: SLOT_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dotMuted: {
    opacity: 0.7,
  },
  todayBar: {
    width: 4,
    height: SLOT_HEIGHT,
    borderRadius: 999,
  },
  label: {
    marginTop: 4,
    fontSize: 11,
  },
  labelStrong: {
    fontWeight: '700',
  },
});
