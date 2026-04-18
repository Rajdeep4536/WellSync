import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop, Text as SvgText } from 'react-native-svg';

import { theme } from '../../theme';

export type WaterLineChartPoint = {
  label: string;
  value: number;
  accent?: boolean;
};

type WaterLineChartProps = {
  data: WaterLineChartPoint[];
  height?: number;
};

/**
 * Small, self-contained SVG line chart tuned for Water screen.
 * (Not a generic chart engine; only supports the subset we need.)
 */
export function WaterLineChart({ data, height = 176 }: WaterLineChartProps) {
  const safe = data.length ? data : [{ label: '', value: 0 }];
  const values = safe.map(p => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values, 1);
  const rangeVal = Math.max(1, maxVal - minVal);

  const width = 320;
  const padX = 12;
  const padTop = 20;
  const padBottom = 28;

  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const count = safe.length;

  const getX = (i: number) => padX + (innerW * (count === 1 ? 0.5 : i / (count - 1)));
  const getY = (v: number) => padTop + innerH * (1 - (v - minVal) / rangeVal);

  const points = safe.map((p, i) => ({ x: getX(i), y: getY(p.value), ...p }));

  const d = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(' ');

  // Area fill path: close down to baseline.
  const baselineY = padTop + innerH;
  const areaD = `${d} L ${points[points.length - 1]?.x.toFixed(2)} ${baselineY} L ${points[0]?.x.toFixed(2)} ${baselineY} Z`;

  const accentIndex = safe.findIndex(p => p.accent);

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="waterLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={theme.palette.blue} stopOpacity={0.95} />
            <Stop offset="100%" stopColor={theme.palette.cyan} stopOpacity={0.95} />
          </LinearGradient>
          <LinearGradient id="waterAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.palette.blue} stopOpacity={0.25} />
            <Stop offset="100%" stopColor={theme.palette.background} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* horizontal grid + y-axis labels */}
        {([1, 0.75, 0.5, 0.25, 0] as const).map((t, i) => {
          const y = padTop + innerH * t;
          const label = Math.round(minVal + rangeVal * (1 - t));
          return (
            <React.Fragment key={i}>
              <Line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke={theme.palette.border}
                strokeDasharray="3 4"
                strokeWidth={1}
              />
              <SvgText x={padX} y={y - 3} fontSize="10" fill={theme.palette.textMuted} fontWeight="700">
                {label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* area */}
        <Path d={areaD} fill="url(#waterAreaGrad)" />

        {/* line */}
        <Path d={d} stroke="url(#waterLineGrad)" strokeWidth={2.2} fill="none" />

        {/* end cap emphasis */}
        {accentIndex >= 0 && points[accentIndex] ? (
          <Circle
            cx={points[accentIndex].x}
            cy={points[accentIndex].y}
            r={4.6}
            fill={theme.palette.cyan}
          />
        ) : null}
      </Svg>

      {/* x labels row */}
      <View style={styles.labelsRow}>
        {safe.map((p, i) => (
          <Text
            key={`${p.label}-${i}`}
            style={[
              styles.label,
              p.accent ? styles.activeLabel : null,
            ]}>
            {p.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  labelsRow: {
    marginTop: -26,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  activeLabel: {
    color: theme.palette.text,
  },
});

