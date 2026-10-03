import React from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';
import { formatPercent } from '../../utils/format';

type CircularProgressProps = {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  gradientId: string;
  colors?: [string, string];
  /** Track ring colour. Defaults to t.surface3. */
  trackColor?: string;
  centerIcon?: React.ReactNode;
  showValue?: boolean;
  centerValueText?: string;
  centerContent?: React.ReactNode;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function CircularProgress({
  value,
  size = 72,
  strokeWidth = 6,
  label,
  gradientId,
  colors,
  trackColor,
  centerIcon,
  showValue = true,
  centerValueText,
  centerContent,
}: CircularProgressProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const ringColors = colors ?? [t.primary, t.accent];
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = React.useRef(new Animated.Value(0)).current;
  const [strokeDashoffset, setStrokeDashoffset] = React.useState(circumference);
  const target = Math.max(0, Math.min(value, 100)) / 100;

  React.useEffect(() => {
    const listenerId = progress.addListener(({ value: animatedValue }) => {
      setStrokeDashoffset(circumference - animatedValue * circumference);
    });
    if (reduceMotion) {
      progress.setValue(target);
    } else {
      Animated.timing(progress, {
        toValue: target,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
    return () => {
      progress.removeListener(listenerId);
    };
  }, [circumference, progress, target, reduceMotion]);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={ringColors[0]} />
            <Stop offset="100%" stopColor={ringColors[1]} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor ?? t.surface3}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {target > 0 ? (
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
        ) : null}
      </Svg>
      <View style={styles.center}>
        {centerContent ? (
          centerContent
        ) : (
          <>
            {centerIcon ? <View>{centerIcon}</View> : null}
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

const useStyles = makeStyles(t => ({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
  },
  value: {
    ...typeScale.headline,
    fontWeight: '800',
    color: t.text,
  },
  label: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
}));
