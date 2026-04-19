import React from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { theme } from '../../theme';

type BarPoint = {
  label: string;
  value: number;
  accent?: boolean;
};

type Props = {
  data: BarPoint[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  color?: string;
  max?: number;
};

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const ANIMATION_DURATION_MS = 700;
const PER_BAR_STAGGER_MS = 45;

export function SimpleBarChart({
  data,
  selectedIndex,
  onSelect,
  color = theme.palette.primary,
  max,
}: Props) {
  const safeData = data.length ? data : [{ label: '', value: 0 }];
  const chartMax = max ?? Math.max(...safeData.map(item => item.value), 1);
  const width = 320;
  const height = 176;
  const chartHeight = 132;
  const sidePadding = 12;
  const columnCount = Math.max(safeData.length, 1);
  const innerWidth = width - sidePadding * 2;
  const columnWidth = innerWidth / columnCount;
  const isSingleColumn = columnCount === 1;
  const minBarWidth = isSingleColumn ? 56 : 16;
  const maxBarWidth = isSingleColumn ? 72 : columnCount <= 4 ? 54 : 38;
  const barWidth = Math.max(minBarWidth, Math.min(maxBarWidth, columnWidth * 0.62));

  // Single progress value drives every bar. Each bar reads a time-shifted
  // slice via `interpolate` so they animate in sequence without needing one
  // Animated.Value per bar — cheap and avoids re-creating refs on data change.
  const progress = React.useRef(new Animated.Value(0)).current;

  // Restart the animation whenever the underlying data set changes (filter /
  // range switch in the parent screen). A dependency on `safeData.length` +
  // the stringified labels is enough to distinguish meaningful changes.
  const dataFingerprint = React.useMemo(
    () => safeData.map(item => `${item.label}:${Math.round(item.value * 100)}`).join('|'),
    [safeData],
  );

  React.useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: ANIMATION_DURATION_MS + PER_BAR_STAGGER_MS * columnCount,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [dataFingerprint, columnCount, progress]);

  return (
    <View style={styles.chart}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0.25, 0.5, 0.75].map(marker => {
          const y = chartHeight - chartHeight * marker + 10;
          return (
            <Line
              key={marker}
              x1={0}
              x2={width}
              y1={y}
              y2={y}
              stroke={theme.palette.border}
              strokeDasharray="3 4"
              strokeWidth={1}
            />
          );
        })}
        {safeData.map((item, index) => {
          const barHeight = Math.max(18, (item.value / chartMax) * chartHeight);
          const x = sidePadding + index * columnWidth + (columnWidth - barWidth) / 2;
          const y = chartHeight - barHeight + 10;
          const isSelected = selectedIndex === index || item.accent;

          // Stagger window: bar[i] animates across [start, start + slotSpan].
          // Clamping extrapolation keeps the value at 0 before its window and
          // at 1 afterwards, so bars don't "flicker" into existence.
          const totalMs = ANIMATION_DURATION_MS + PER_BAR_STAGGER_MS * columnCount;
          const startT = Math.min(0.95, (PER_BAR_STAGGER_MS * index) / totalMs);
          const endT = Math.min(1, startT + ANIMATION_DURATION_MS / totalMs);
          const barProgress = progress.interpolate({
            inputRange: [startT, endT],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          });
          const animatedHeight = barProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, barHeight],
          });
          // y grows downward in SVG space. To make the bar grow "up from the
          // track baseline", y must move from (10 + chartHeight) to its final
          // position while height grows from 0 to target.
          const animatedY = barProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [chartHeight + 10, y],
          });

          return (
            <React.Fragment key={`${item.label}-${index}`}>
              <Rect
                x={x}
                y={10}
                width={barWidth}
                height={chartHeight}
                rx={8}
                fill={theme.palette.surfaceMuted}
              />
              <AnimatedRect
                x={x}
                y={animatedY}
                width={barWidth}
                height={animatedHeight}
                rx={8}
                fill={isSelected ? color : '#2A2E34'}
                opacity={selectedIndex == null || selectedIndex === index ? 1 : 0.52}
              />
              <SvgText
                x={x + barWidth / 2}
                y={155}
                fontSize="10"
                fill={isSelected ? theme.palette.text : theme.palette.textMuted}
                fontWeight="600"
                textAnchor="middle">
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
      {safeData.map((item, index) => {
        const isSelected = selectedIndex === index || item.accent;

        return (
          <Pressable
            key={`${item.label}-${index}`}
            style={[
              styles.hitArea,
              {
                left: `${(index / columnCount) * 100}%`,
                width: `${100 / columnCount}%`,
              },
            ]}
            onPress={() => onSelect?.(index)}>
            <Text style={[styles.barValue, isSelected && styles.barValueSelected]}>
              {Math.round(item.value)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    position: 'relative',
  },
  hitArea: {
    position: 'absolute',
    top: 0,
    bottom: 12,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  barValue: {
    color: theme.palette.textSoft,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 0,
  },
  barValueSelected: {
    color: theme.palette.text,
  },
});
