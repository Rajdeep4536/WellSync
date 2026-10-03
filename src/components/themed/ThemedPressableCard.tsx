import React, { PropsWithChildren } from 'react';
import { Animated, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useReduceMotion } from '../auth/useReduceMotion';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { TintKey, radii } from '../../theme/tokens';
import { useEntrance } from './useEntrance';

type ThemedPressableCardProps = PropsWithChildren<{
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  /** Entrance stagger position. */
  index?: number;
  tint?: TintKey;
  /** Outer (layout) style, e.g. flex / width in a grid. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Card (surface) style, e.g. padding / gap overrides. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}>;

/** ThemedCard look + entrance, with spring press-scale feedback. */
export function ThemedPressableCard({
  onPress,
  onLongPress,
  disabled,
  index = 0,
  tint,
  containerStyle,
  style,
  accessibilityLabel,
  accessibilityHint,
  children,
}: ThemedPressableCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(index, reduceMotion);

  return (
    <Animated.View style={[entrance, containerStyle]}>
      <AnimatedPressable
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={[styles.card, tint ? { backgroundColor: t.tint[tint] } : null, style]}>
        {t.cardHighlight ? (
          <LinearGradient
            pointerEvents="none"
            colors={t.cardHighlight}
            style={styles.highlight}
          />
        ) : null}
        {children}
      </AnimatedPressable>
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
