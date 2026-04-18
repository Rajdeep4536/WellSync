import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { theme } from '../../theme';
import { formatPercent } from '../../utils/format';

type HomeCircularRingProps = {
  value: number; // 0-100 percent for center display
  size?: number;
  strokeWidth?: number;
  gradientColors: readonly [string, string];
  showValue?: boolean;
};

export function HomeCircularRing({
  value,
  size = 72,
  strokeWidth = 7,
  gradientColors,
  showValue = true,
}: HomeCircularRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = React.useRef(new Animated.Value(0)).current;
  const [strokeDashoffset, setStrokeDashoffset] = React.useState(circumference);

  const AnimatedCircle = React.useMemo(() => Animated.createAnimatedComponent(Circle), []);

  React.useEffect(() => {
    const listenerId = progress.addListener(({ value: animatedValue }) => {
      setStrokeDashoffset(circumference - animatedValue * circumference);
    });

    Animated.timing(progress, {
      toValue: Math.max(0, Math.min(value, 100)) / 100,
      duration: 450,
      useNativeDriver: false,
    }).start();

    return () => {
      progress.removeListener(listenerId);
    };
  }, [circumference, progress, value]);

  const gradientId = React.useId();

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={gradientColors[0]} />
            <Stop offset="100%" stopColor={gradientColors[1]} />
          </LinearGradient>
        </Defs>

        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.palette.surfaceSoft}
          strokeWidth={strokeWidth}
          fill="none"
        />

        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {showValue ? (
        <View style={styles.center} pointerEvents="none">
          <Text style={styles.value}>{formatPercent(value)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: 18,
  },
});
