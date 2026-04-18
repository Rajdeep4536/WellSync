import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '../../theme';

type AnalyticsBarChartProps = {
  data: number[];
  labels: string[];
  selectedIndex: number;
  goal: number;
  unit: string;
  onSelect: (index: number) => void;
};

export function AnalyticsBarChart({
  data,
  labels,
  selectedIndex,
  goal,
  unit,
  onSelect,
}: AnalyticsBarChartProps) {
  const max = Math.max(...data, goal, 1);
  const goalPercent = Math.min(100, (goal / max) * 100);
  const selectedValue = data[selectedIndex] ?? 0;
  const selectedLabel = labels[selectedIndex] ?? '';

  return (
    <View style={styles.container}>
      <View style={styles.tooltip}>
        <Text style={styles.tooltipValue}>
          {Math.round(selectedValue)} {unit}
        </Text>
        <Text style={styles.tooltipLabel}>{selectedLabel}</Text>
      </View>
      <View style={styles.chartArea}>
        <View style={[styles.goalLine, { bottom: `${goalPercent}%` }]} />
        {data.map((value, index) => {
          const heightPercent = Math.max(8, (value / max) * 100);
          const selected = selectedIndex === index;

          return (
            <Pressable
              key={`${labels[index]}-${index}`}
              style={styles.barColumn}
              onPress={() => onSelect(index)}>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    selected ? styles.barSelected : styles.barDefault,
                    { height: `${heightPercent}%` },
                  ]}
                />
              </View>
              <Text
                style={[styles.barLabel, selected && styles.barLabelSelected]}>
                {labels[index]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.goalCaption}>
        Goal line: {Math.round(goal)} {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.sm,
  },
  tooltip: {
    alignSelf: 'flex-start',
    backgroundColor: theme.palette.surfaceSoft,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  tooltipValue: {
    color: theme.palette.text,
    fontWeight: '700',
  },
  tooltipLabel: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
  },
  chartArea: {
    height: 220,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    position: 'relative',
  },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.palette.warning,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surfaceMuted,
    padding: 4,
  },
  bar: {
    width: '100%',
    borderRadius: theme.radius.sm,
  },
  barDefault: {
    backgroundColor: theme.palette.blue,
  },
  barSelected: {
    backgroundColor: theme.palette.primary,
  },
  barLabel: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
  },
  barLabelSelected: {
    color: theme.palette.text,
    fontWeight: '700',
  },
  goalCaption: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
  },
});
