import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../../theme';

type MiniBarChartProps = {
  data: number[];
  labels: string[];
  highlightIndex?: number;
};

export function MiniBarChart({
  data,
  labels,
  highlightIndex,
}: MiniBarChartProps) {
  const max = Math.max(...data, 1);

  return (
    <View style={styles.container}>
      {data.map((value, index) => {
        const valueT = Math.min(1, Math.max(0, value / max));
        const isHigh = valueT >= 0.55;
        const isLow = valueT <= 0.25;

        const dotSize = isHigh ? 14 : 12;
        const dotColor = isHigh ? theme.palette.success : theme.palette.surfaceSoft;

        // The reference shows only a short colored indicator on very low days.
        // For most days, we render just the dots.
        const showLine = isLow;
        const lineHeight = showLine ? 7 : 0;
        const lineColor = theme.palette.primary;

        return (
          <View key={`${labels[index]}-${index}`} style={styles.column}>
            {showLine ? (
              <View style={[styles.line, { height: lineHeight, backgroundColor: lineColor }]} />
            ) : null}
            <View
              style={[
                styles.dot,
                {
                  width: dotSize,
                  height: dotSize,
                  backgroundColor: dotColor,
                  opacity: isHigh ? 1 : 0.45,
                },
              ]}
            />
            <Text
              style={[
                styles.label,
                isHigh ? { color: theme.palette.text, fontWeight: '700' } : null,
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
    gap: 0,
    marginTop: 0,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  line: {
    width: 4,
    borderRadius: 999,
  },
  dot: {
    borderRadius: 999,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: 11,
  },
});
