import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { AnimatedPressable } from '../common/AnimatedPressable';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';

type ThemedIconButtonProps = {
  Icon: LucideIcon;
  onPress?: () => void;
  accessibilityLabel: string;
  /** 'surface' (default): card-coloured circle; 'soft': tinted primary; 'plain': no bg. */
  variant?: 'surface' | 'soft' | 'plain';
  size?: number;
  iconSize?: number;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Circular icon button (back, settings, help) with spring press feedback. */
export function ThemedIconButton({
  Icon,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size = 40,
  iconSize = 20,
  color,
  disabled,
  style,
}: ThemedIconButtonProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const iconColor = color ?? (variant === 'soft' ? t.primaryText : t.text);
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'surface' && styles.surface,
        variant === 'soft' && styles.soft,
        disabled && styles.disabled,
        style,
      ]}>
      <Icon color={iconColor} size={iconSize} />
    </AnimatedPressable>
  );
}

const useStyles = makeStyles(t => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  surface: {
    backgroundColor: t.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    ...t.cardShadow,
  },
  soft: {
    backgroundColor: t.primarySoft,
  },
  disabled: {
    opacity: 0.5,
  },
}));
