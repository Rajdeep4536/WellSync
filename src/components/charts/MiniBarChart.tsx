import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
};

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
              {isToday ? (
                <View style={styles.todayBar} />
              ) : (
                <View
                  style={[
                    styles.dot,
                    isGoalMet ? styles.dotGoalMet : styles.dotMuted,
                  ]}
                />
              )}
            </View>
            <Text
              style={[
                styles.label,
                isToday
                  ? styles.labelToday
                  : isGoalMet
                    ? styles.labelGoalMet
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
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dotGoalMet: {
    backgroundColor: theme.palette.success,
  },
  dotMuted: {
    backgroundColor: theme.palette.surfaceSoft,
    opacity: 0.7,
  },
  todayBar: {
    width: 4,
    height: 22,
    borderRadius: 999,
    backgroundColor: theme.palette.primary,
  },
  label: {
    marginTop: 4,
    color: theme.palette.textMuted,
    fontSize: 11,
  },
  labelGoalMet: {
    color: theme.palette.text,
    fontWeight: '700',
  },
  labelToday: {
    color: theme.palette.primary,
    fontWeight: '700',
  },
});
