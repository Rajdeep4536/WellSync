import React, { PropsWithChildren } from 'react';
import { Animated, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { TintKey, motion, radii } from '../../theme/tokens';

type AnimatedCardProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  /** Entrance delay in ms (fade + rise). */
  delay?: number;
  /** Optional soft background tint (same keys as ThemedCard). */
  tint?: TintKey;
}>;

/**
 * Theme-aware card with a delay-based entrance. Same surface, radius,
 * hairline border and shadow as ThemedCard (Home), so cards match across
 * screens in light and dark. Prefer ThemedCard(index) for new code.
 */
export function AnimatedCard({ children, style, delay = 0, tint }: AnimatedCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const opacity = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(motion.entrance.fromY)).current;

  React.useEffect(() => {
    if (reduceMotion) {
      translateY.setValue(0);
      const fade = Animated.timing(opacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      });
      fade.start();
      return () => fade.stop();
    }
    const animation = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: motion.entrance.duration,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        ...motion.entrance.spring,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [delay, opacity, reduceMotion, translateY]);

  return (
    <Animated.View
      style={[
        styles.card,
        tint ? { backgroundColor: t.tint[tint] } : null,
        style,
        { opacity, transform: [{ translateY }] },
      ]}>
      {t.cardHighlight ? (
        <LinearGradient
          pointerEvents="none"
          colors={t.cardHighlight}
          style={styles.highlight}
        />
      ) : null}
      {children}
    </Animated.View>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    backgroundColor: t.surface,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    ...t.cardShadow,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 48,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
  },
}));
