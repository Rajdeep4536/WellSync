import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { withAlpha } from '../activity/ringMath';
import { useAppTheme } from '../../theme/ThemeProvider';
import type { GradientPair } from '../../theme/tokens';

type IconChipProps = {
  Icon: LucideIcon;
  /** Accent colour (#RRGGBB). Soft: icon colour + tinted bg. Solid: bg. */
  color?: string;
  /** 'soft' (default): tinted square; 'solid': filled; 'gradient': uses `colors`. */
  variant?: 'soft' | 'solid' | 'gradient';
  colors?: GradientPair;
  size?: number;
  iconSize?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Rounded-square icon badge used by list rows, stat tiles and headers.
 * Gradient variant matches Home's IconBox look (white glyph on gradient).
 */
export function IconChip({
  Icon,
  color,
  variant = 'soft',
  colors,
  size = 36,
  iconSize,
  radius,
  style,
}: IconChipProps) {
  const { t, isDark } = useAppTheme();
  const accent = color ?? t.primary;
  const glyph = iconSize ?? Math.round(size * 0.48);
  const box: ViewStyle = {
    width: size,
    height: size,
    borderRadius: radius ?? Math.round(size * 0.33),
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (variant === 'gradient') {
    return (
      <LinearGradient
        colors={colors ?? t.primaryGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[box, style]}>
        <Icon color="#FFFFFF" size={glyph} />
      </LinearGradient>
    );
  }
  if (variant === 'solid') {
    return (
      <View style={[box, { backgroundColor: accent }, style]}>
        <Icon color="#FFFFFF" size={glyph} />
      </View>
    );
  }
  return (
    <View style={[box, { backgroundColor: withAlpha(accent, isDark ? 0.18 : 0.12) }, style]}>
      <Icon color={accent} size={glyph} />
    </View>
  );
}
