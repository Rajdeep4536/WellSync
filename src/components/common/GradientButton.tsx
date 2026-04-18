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
import { theme } from '../../theme';

type Props = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  loading?: boolean;
  fullWidth?: boolean;
  leftSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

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
  const isDisabled = disabled || loading;
  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? theme.palette.text : '#FFFFFF'} />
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
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}>
      {variant === 'primary' ? (
        <LinearGradient
          colors={[theme.palette.primary, theme.palette.primaryDark]}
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

const styles = StyleSheet.create({
  base: {
    borderRadius: theme.radius.md,
    overflow: 'hidden',
  },
  fullWidth: {
    width: '100%',
  },
  gradient: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
  },
  flat: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.palette.surfaceMuted,
  },
  outline: {
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: 'transparent',
  },
  secondary: {
    backgroundColor: theme.palette.surfaceMuted,
  },
  danger: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  outlineLabel: {
    color: theme.palette.text,
  },
  secondaryLabel: {
    color: theme.palette.text,
  },
  dangerLabel: {
    color: '#FCA5A5',
  },
  disabled: {
    opacity: 0.6,
  },
});
