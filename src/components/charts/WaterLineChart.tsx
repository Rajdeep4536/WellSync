import React from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop, Text as SvgText } from 'react-native-svg';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';

export type WaterLineChartPoint = {
  label: string;
  value: number;
  accent?: boolean;
};

type WaterLineChartProps = {
  data: WaterLineChartPoint[];
  height?: number;
  /** Line gradient colours. Defaults to the water ring palette. */
  colors?: [string, string];
};

/** Smallest "round" (1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5) x 10^n step whose 4 multiples cover `max`, times 4. */
function niceCeil(max: number): number {
  const raw = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10].map(m => m * mag).find(v => v >= raw) ?? raw;
  return step * 4;
}

/**
 * Small, self-contained SVG line chart tuned for Water screen.
 * (Not a generic chart engine; only supports the subset we need.)
 */
export function WaterLineChart({ data, height = 176, colors }: WaterLineChartProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const [c0, c1] = colors ?? t.rings.water.colors;
  const safe = data.length ? data : [{ label: '', value: 0 }];
  const values = safe.map(p => p.value);
  // Intake is never negative: anchor at 0 and round the top to a "nice"
  // value so the four grid steps read as whole numbers (0 / 250 / 500 ...).
  const minVal = 0;
  const rangeVal = niceCeil(Math.max(...values, 1));

  const width = 320;
  const padX = 12;
  // Left gutter for the y-axis labels so they never sit on the line.
  const padLeft = 34;
  const padTop = 20;
  const padBottom = 28;

  const innerW = width - padLeft - padX;
  const innerH = height - padTop - padBottom;
  const count = safe.length;

  const getX = (i: number) => padLeft + (innerW * (count === 1 ? 0.5 : i / (count - 1)));
  const getY = (v: number) => padTop + innerH * (1 - (v - minVal) / rangeVal);

  const points = safe.map((p, i) => ({ x: getX(i), y: getY(p.value), ...p }));

  const d = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(' ');

  // Area fill path: close down to baseline.
  const baselineY = padTop + innerH;
  const areaD = `${d} L ${points[points.length - 1]?.x.toFixed(2)} ${baselineY} L ${points[0]?.x.toFixed(2)} ${baselineY} Z`;

  const accentIndex = safe.findIndex(p => p.accent);
  const labelEvery = count > 12 ? Math.ceil(count / 7) : 1;

  // Soft fade + rise whenever the data set changes (range switch).
  const fingerprint = safe.map(p => `${p.label}:${p.value}`).join('|');
  const reveal = React.useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  React.useEffect(() => {
    if (reduceMotion) {
      reveal.setValue(1);
      return;
    }
    reveal.setValue(0);
    const anim = Animated.timing(reveal, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [fingerprint, reduceMotion, reveal]);
  const revealStyle = {
    opacity: reveal,
    transform: [
      { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
    ],
  };

  return (
    <View style={styles.wrap}>
      <Animated.View style={revealStyle}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="waterLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={c0} stopOpacity={1} />
            <Stop offset="100%" stopColor={c1} stopOpacity={1} />
          </LinearGradient>
          <LinearGradient id="waterAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={c0} stopOpacity={0.22} />
            <Stop offset="100%" stopColor={c0} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* horizontal grid + y-axis labels */}
        {([1, 0.75, 0.5, 0.25, 0] as const).map((frac, i) => {
          const y = padTop + innerH * frac;
          const label = Math.round(minVal + rangeVal * (1 - frac));
          return (
            <React.Fragment key={i}>
              <Line
                x1={padLeft}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke={t.separator}
                strokeDasharray="3 4"
                strokeWidth={1}
              />
              <SvgText
                x={padLeft - 8}
                y={y + 3.5}
                fontSize="10"
                fill={t.textTertiary}
                fontWeight="600"
                textAnchor="end">
                {label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* area */}
        <Path d={areaD} fill="url(#waterAreaGrad)" />

        {/* line */}
        <Path d={d} stroke="url(#waterLineGrad)" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />

        {/* end cap emphasis */}
        {accentIndex >= 0 && points[accentIndex] ? (
          <>
            <Circle
              cx={points[accentIndex].x}
              cy={points[accentIndex].y}
              r={9}
              fill={c1}
              opacity={0.18}
            />
            <Circle
              cx={points[accentIndex].x}
              cy={points[accentIndex].y}
              r={4.8}
              fill={c1}
              stroke={t.surface}
              strokeWidth={2}
            />
          </>
        ) : null}

        {/* x labels, aligned to their points; dense ranges show every nth */}
        {points.map((pt, i) =>
          pt.accent || i % labelEvery === 0 ? (
            <SvgText
              key={`${pt.label}-${i}`}
              x={pt.x}
              y={height - 8}
              fontSize="10"
              fill={pt.accent ? t.text : t.textTertiary}
              fontWeight={pt.accent ? '700' : '600'}
              textAnchor="middle">
              {pt.label}
            </SvgText>
          ) : null,
        )}
      </Svg>
      </Animated.View>

    </View>
  );
}

const useStyles = makeStyles(() => ({
  wrap: {
    width: '100%',
  },
}));

