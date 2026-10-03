import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { radii } from '../../theme/tokens';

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
  const styles = useStyles();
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

const useStyles = makeStyles(t => ({
  container: {
    gap: 12,
  },
  tooltip: {
    alignSelf: 'flex-start',
    backgroundColor: t.surface3,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tooltipValue: {
    color: t.text,
    fontWeight: '700',
  },
  tooltipLabel: {
    color: t.textTertiary,
    fontSize: 10,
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
    borderColor: t.warning,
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
    borderRadius: radii.md,
    backgroundColor: t.surface2,
    padding: 4,
  },
  bar: {
    width: '100%',
    borderRadius: radii.sm,
  },
  barDefault: {
    backgroundColor: t.rings.water.colors[0],
  },
  barSelected: {
    backgroundColor: t.primary,
  },
  barLabel: {
    color: t.textTertiary,
    fontSize: 10,
  },
  barLabelSelected: {
    color: t.text,
    fontWeight: '700',
  },
  goalCaption: {
    color: t.textTertiary,
    fontSize: 10,
  },
}));
