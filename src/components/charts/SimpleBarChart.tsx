import React from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { withAlpha } from '../activity/ringMath';
import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';

type BarPoint = {
  label: string;
  value: number;
  accent?: boolean;
};

type Props = {
  data: BarPoint[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** Accent / selected bar colour. Defaults to t.primary. */
  color?: string;
  max?: number;
  /** Unselected bar colour. Defaults to `color` at low alpha. */
  barColor?: string;
  /** Full-height column track colour. Defaults to t.surface2. */
  trackColor?: string;
};

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** Whole numbers with separators; fractional values (km) keep one decimal. */
const formatBarValue = (value: number) =>
  Number.isInteger(value) ? value.toLocaleString() : value.toFixed(1);

const ANIMATION_DURATION_MS = 700;
const PER_BAR_STAGGER_MS = 45;

export function SimpleBarChart({
  data,
  selectedIndex,
  onSelect,
  color,
  max,
  barColor,
  trackColor,
}: Props) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const accentColor = color ?? t.primary;
  const restColor = barColor ?? withAlpha(accentColor, isDark ? 0.34 : 0.26);
  const columnTrack = trackColor ?? t.surface2;
  const safeData = React.useMemo<BarPoint[]>(
    () => (data.length ? data : [{ label: '', value: 0 }]),
    [data],
  );
  const chartMax = max ?? Math.max(...safeData.map(item => item.value), 1);
  const width = 320;
  // Headroom above the tallest bar for its value label.
  const top = 22;
  const chartHeight = 132;
  const labelY = top + chartHeight + 16;
  const height = labelY + 6;
  const sidePadding = 12;
  const columnCount = Math.max(safeData.length, 1);
  const innerWidth = width - sidePadding * 2;
  const columnWidth = innerWidth / columnCount;
  const isSingleColumn = columnCount === 1;
  const minBarWidth = isSingleColumn ? 56 : Math.min(16, columnWidth * 0.78);
  const maxBarWidth = isSingleColumn ? 72 : columnCount <= 4 ? 54 : 38;
  const barWidth = Math.max(minBarWidth, Math.min(maxBarWidth, columnWidth * 0.62));
  const barRadius = Math.min(8, barWidth / 2);
  // Dense ranges (month / year): thin out axis labels and per-bar values.
  const labelEvery = columnCount > 12 ? Math.ceil(columnCount / 7) : 1;
  const showAllValues = columnCount <= 8;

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
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: ANIMATION_DURATION_MS + PER_BAR_STAGGER_MS * columnCount,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [dataFingerprint, columnCount, progress, reduceMotion]);

  return (
    <View style={styles.chart}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0.25, 0.5, 0.75].map(marker => {
          const y = top + chartHeight - chartHeight * marker;
          return (
            <Line
              key={marker}
              x1={0}
              x2={width}
              y1={y}
              y2={y}
              stroke={t.separator}
              strokeDasharray="3 4"
              strokeWidth={1}
            />
          );
        })}
        {safeData.map((item, index) => {
          // Zero days show only the column track; tiny values keep a visible stub.
          const barHeight =
            item.value > 0 ? Math.max(barWidth, (item.value / chartMax) * chartHeight) : 0;
          const x = sidePadding + index * columnWidth + (columnWidth - barWidth) / 2;
          const y = top + chartHeight - barHeight;
          const isSelected = selectedIndex === index || item.accent;
          const showLabel = isSelected || index % labelEvery === 0;
          const showValue = showAllValues || isSelected;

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
            outputRange: [top + chartHeight, y],
          });

          return (
            <React.Fragment key={`${item.label}-${index}`}>
              <Rect
                x={x}
                y={top}
                width={barWidth}
                height={chartHeight}
                rx={barRadius}
                fill={columnTrack}
              />
              <AnimatedRect
                x={x}
                y={animatedY}
                width={barWidth}
                height={animatedHeight}
                rx={barRadius}
                fill={isSelected ? accentColor : restColor}
                opacity={selectedIndex == null || selectedIndex === index ? 1 : 0.52}
              />
              {showValue ? (
                <SvgText
                  x={x + barWidth / 2}
                  y={Math.min(y, top + chartHeight) - 6}
                  fontSize="10"
                  fill={isSelected ? t.text : t.textSecondary}
                  fontWeight={isSelected ? '700' : '600'}
                  textAnchor="middle">
                  {formatBarValue(item.value)}
                </SvgText>
              ) : null}
              {showLabel ? (
                <SvgText
                  x={x + barWidth / 2}
                  y={labelY}
                  fontSize="10"
                  fill={isSelected ? t.text : t.textTertiary}
                  fontWeight={isSelected ? '700' : '600'}
                  textAnchor="middle">
                  {item.label}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
      {onSelect ? (
        <View style={[styles.hitRow, { paddingHorizontal: `${(sidePadding / width) * 100}%` }]}>
          {safeData.map((item, index) => (
            <Pressable
              key={`${item.label}-${index}`}
              style={styles.hitArea}
              accessibilityRole="button"
              accessibilityLabel={`${item.label} ${Math.round(item.value)}`}
              onPress={() => onSelect(index)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  chart: {
    position: 'relative',
  },
  hitRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  hitArea: {
    flex: 1,
  },
}));
