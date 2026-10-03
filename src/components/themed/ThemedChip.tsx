import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, Text, ViewStyle } from 'react-native';

import { withAlpha } from '../activity/ringMath';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { radii, typeScale } from '../../theme/tokens';

type ThemedChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  Icon?: LucideIcon;
  /** Selected accent (#RRGGBB). Defaults to t.primary. */
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Selectable pill (filters, presets). Selected: tinted fill + accent text. */
export function ThemedChip({
  label,
  selected = false,
  onPress,
  Icon,
  color,
  disabled,
  style,
  accessibilityLabel,
}: ThemedChipProps) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const accent = color ?? t.primary;
  const fg = selected ? (color ?? t.primaryText) : t.textSecondary;
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled: Boolean(disabled) }}
      style={[
        styles.chip,
        selected && {
          backgroundColor: withAlpha(accent, isDark ? 0.2 : 0.12),
          borderColor: withAlpha(accent, isDark ? 0.55 : 0.4),
        },
        disabled && styles.disabled,
        style,
      ]}>
      {Icon ? <Icon color={fg} size={15} /> : null}
      <Text style={[styles.label, { color: fg }, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const useStyles = makeStyles(t => ({
  chip: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: t.surface2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  label: {
    ...typeScale.callout,
  },
  labelSelected: {
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
}));
