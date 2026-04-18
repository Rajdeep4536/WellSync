import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { theme } from '../../theme';
import { formatPercent } from '../../utils/format';

type CircularProgressProps = {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  gradientId: string;
  colors?: [string, string];
  centerIcon?: React.ReactNode;
  showValue?: boolean;
  centerValueText?: string;
  centerContent?: React.ReactNode;
};

export function CircularProgress({
  value,
  size = 72,
  strokeWidth = 6,
  label,
  gradientId,
  colors = [theme.palette.primary, theme.palette.accent],
  centerIcon,
  showValue = true,
  centerValueText,
  centerContent,
}: CircularProgressProps) {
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
      toValue: Math.min(value, 100) / 100,
      duration: 500,
      useNativeDriver: false,
    }).start();
    return () => {
      progress.removeListener(listenerId);
    };
  }, [circumference, progress, value]);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={colors[0]} />
            <Stop offset="100%" stopColor={colors[1]} />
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
      <View style={styles.center}>
        {centerContent ? (
          centerContent
        ) : (
          <>
            {centerIcon ? <View style={styles.iconWrap}>{centerIcon}</View> : null}
            {(centerValueText !== undefined || showValue) && (
              <Text style={styles.value}>{centerValueText ?? formatPercent(value)}</Text>
            )}
            {label ? <Text style={styles.label}>{label}</Text> : null}
          </>
        )}
      </View>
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
    flexDirection: 'column',
  },
  iconWrap: {
    marginBottom: 0,
  },
  value: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: 18,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
  },
});
