import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { useReduceMotion } from '../auth/useReduceMotion';
import { useIntroDone } from '../../theme/introGate';
import type { GradientPair } from '../../theme/tokens';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type SparklineProps = {
  points: number[];
  /** Line gradient (#RRGGBB pair). */
  colors: GradientPair;
  /** Unique per screen (SVG gradient id). */
  id: string;
  height?: number;
  /** Draw-on delay (ms). */
  delay?: number;
};

const PAD = 5;
const DOT = 7;

/**
 * Responsive smoothed sparkline: draws on once (JS-driven, SVG prop), the
 * area fades in, and the latest point gets a soft native-driven pulse.
 * Reduced motion: static.
 */
export function Sparkline({ points, colors, id, height = 40, delay = 0 }: SparklineProps) {
  const reduceMotion = useReduceMotion();
  const introDone = useIntroDone();
  const [width, setWidth] = useState(0);
  const draw = useRef(new Animated.Value(0)).current;
  const areaOpacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  const geo = useMemo(() => {
    const safe = points.length > 1 ? points : [points[0] ?? 0, points[0] ?? 0];
    const max = Math.max(...safe, 1);
    const min = Math.min(...safe, 0);
    const range = Math.max(max - min, 1);
    const w = Math.max(width - PAD * 2, 1);
    const h = height - PAD * 2;
    const step = w / Math.max(safe.length - 1, 1);
    const coords = safe.map((v, i) => ({
      x: PAD + step * i,
      y: PAD + h - ((v - min) / range) * h,
    }));
    let line = `M${coords[0]!.x},${coords[0]!.y}`;
    let length = 0;
    for (let i = 1; i < coords.length; i += 1) {
      const a = coords[i - 1]!;
      const b = coords[i]!;
      const mx = (a.x + b.x) / 2;
      line += ` C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
      length += Math.hypot(b.x - a.x, b.y - a.y);
    }
    const last = coords[coords.length - 1]!;
    const area = `${line} L${last.x},${height} L${coords[0]!.x},${height} Z`;
    // Bezier curves are a little longer than the chords; pad generously.
    return { line, area, last, length: Math.max(length * 1.25, 1) };
  }, [points, width, height]);

  useEffect(() => {
    if (width <= 0) {
      return;
    }
    if (reduceMotion) {
      draw.setValue(1);
      areaOpacity.setValue(1);
      pulse.setValue(0);
      return;
    }
    if (!introDone) {
      return;
    }
    draw.setValue(0);
    areaOpacity.setValue(0);
    const intro = Animated.parallel([
      Animated.timing(draw, {
        toValue: 1,
        duration: 900,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(areaOpacity, {
        toValue: 1,
        duration: 600,
        delay: delay + 300,
        useNativeDriver: true,
      }),
    ]);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(600),
      ]),
    );
    intro.start(({ finished }) => {
      if (finished) {
        loop.start();
      }
    });
    return () => {
      intro.stop();
      loop.stop();
    };
  }, [areaOpacity, delay, draw, introDone, pulse, reduceMotion, width, geo.line]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const dashOffset = draw.interpolate({ inputRange: [0, 1], outputRange: [geo.length, 0] });
  const dotOpacity = draw.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0, 0, 1] });
  const haloScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] });
  const haloOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const gradId = `spark-${id}`;
  const areaId = `spark-area-${id}`;

  return (
    <View style={{ height }} onLayout={onLayout} pointerEvents="none">
      {width > 0 ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: areaOpacity }]}>
            <Svg width={width} height={height}>
              <Defs>
                <SvgGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors[0]} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={colors[0]} stopOpacity={0} />
                </SvgGradient>
              </Defs>
              <Path d={geo.area} fill={`url(#${areaId})`} />
            </Svg>
          </Animated.View>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors[0]} />
                <Stop offset="1" stopColor={colors[1]} />
              </SvgGradient>
            </Defs>
            <AnimatedPath
              d={geo.line}
              stroke={`url(#${gradId})`}
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${geo.length} ${geo.length}`}
              strokeDashoffset={dashOffset as unknown as number}
            />
          </Svg>
          {reduceMotion ? null : (
            <Animated.View
              style={[
                styles.halo,
                {
                  left: geo.last.x - DOT / 2,
                  top: geo.last.y - DOT / 2,
                  backgroundColor: colors[1],
                  opacity: haloOpacity,
                  transform: [{ scale: haloScale }],
                },
              ]}
            />
          )}
          <Animated.View
            style={[
              styles.dot,
              {
                left: geo.last.x - DOT / 2,
                top: geo.last.y - DOT / 2,
                backgroundColor: colors[1],
                opacity: dotOpacity,
              },
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  halo: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
  },
});
