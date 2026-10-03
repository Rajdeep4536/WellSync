import React, { PropsWithChildren } from 'react';
import { Animated, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { TintKey, radii } from '../../theme/tokens';
import { useEntrance } from './useEntrance';

type ThemedCardProps = PropsWithChildren<{
  /** Entrance stagger position. */
  index?: number;
  variant?: 'card' | 'hero';
  tint?: TintKey;
  style?: StyleProp<ViewStyle>;
}>;

export function ThemedCard({
  index = 0,
  variant = 'card',
  tint,
  style,
  children,
}: ThemedCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(index, reduceMotion);
  const isHero = variant === 'hero';
  const radius = isHero ? radii.hero : radii.card;

  return (
    <Animated.View
      style={[
        isHero ? styles.hero : styles.card,
        tint && !isHero ? { backgroundColor: t.tint[tint] } : null,
        entrance,
        style,
      ]}>
      {isHero ? (
        <LinearGradient
          pointerEvents="none"
          colors={t.surfaceHero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : null}
      {t.cardHighlight ? (
        <LinearGradient
          pointerEvents="none"
          colors={t.cardHighlight}
          style={[
            styles.highlight,
            { borderTopLeftRadius: radius, borderTopRightRadius: radius },
          ]}
        />
      ) : null}
      {children}
    </Animated.View>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    borderRadius: radii.card,
    padding: 18,
    gap: 14,
    backgroundColor: t.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    ...t.cardShadow,
  },
  hero: {
    borderRadius: radii.hero,
    padding: 20,
    gap: 16,
    // Solid base so Android elevation has something to cast from.
    backgroundColor: t.surfaceHero[1],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    ...t.heroShadow,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 48,
  },
}));
