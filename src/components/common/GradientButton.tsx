import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
  type PressableProps,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { AnimatedPressable } from './AnimatedPressable';
import { withAlpha } from '../activity/ringMath';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type Props = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  loading?: boolean;
  fullWidth?: boolean;
  leftSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Theme-aware button: primary gradient, secondary / outline / danger flat. */
export function GradientButton({
  title,
  variant = 'primary',
  loading,
  disabled,
  fullWidth = true,
  leftSlot,
  style,
  ...props
}: Props) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const isDisabled = disabled || loading;
  const spinnerColor =
    variant === 'primary' ? t.onAccent : variant === 'danger' ? t.primaryText : t.text;
  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <>
          {leftSlot}
          <Text
            style={[
              styles.label,
              variant === 'outline' && styles.outlineLabel,
              variant === 'secondary' && styles.secondaryLabel,
              variant === 'danger' && styles.dangerLabel,
            ]}>
            {title}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <AnimatedPressable
      {...props}
      disabled={isDisabled}
      style={[
        styles.base,
        variant === 'primary' && styles.primaryShadow,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}>
      {variant === 'primary' ? (
        <LinearGradient
          colors={t.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.flat,
            variant === 'outline' && styles.outline,
            variant === 'secondary' && styles.secondary,
            variant === 'danger' && styles.danger,
          ]}>
          {content}
        </View>
      )}
    </AnimatedPressable>
  );
}

const useStyles = makeStyles(t => ({
  base: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  primaryShadow: {
    ...t.cardShadow,
  },
  fullWidth: {
    width: '100%',
  },
  gradient: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  flat: {
    // Same radius as `base` so outline / danger borders aren't clipped square.
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: t.surface2,
  },
  outline: {
    borderWidth: 1,
    borderColor: t.separator,
    backgroundColor: 'transparent',
  },
  secondary: {
    backgroundColor: t.surface2,
  },
  danger: {
    backgroundColor: t.primarySoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: withAlpha(t.primary, 0.35),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    ...typeScale.callout,
    fontWeight: '700',
    color: t.onAccent,
  },
  outlineLabel: {
    color: t.text,
    fontWeight: '600',
  },
  secondaryLabel: {
    color: t.text,
    fontWeight: '600',
  },
  dangerLabel: {
    color: t.primaryText,
  },
  disabled: {
    opacity: 0.5,
  },
}));
