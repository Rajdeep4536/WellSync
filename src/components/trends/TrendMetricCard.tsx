import { ChevronRight, Minus, TrendingUp, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';

import { withAlpha } from '../activity/ringMath';
import { AnimatedNumber } from '../themed/AnimatedNumber';
import { IconChip } from '../themed/IconChip';
import { ThemedPressableCard } from '../themed/ThemedPressableCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { GradientPair, TintKey, radii, typeScale } from '../../theme/tokens';
import type { TrendDelta } from '../../utils/format';
import { Sparkline } from './Sparkline';

type TrendMetricCardProps = {
  label: string;
  /** Count-up target (integer; pass value * 10 for one decimal). */
  countValue: number;
  /** Formats the in-flight count; must return the final display string at `countValue`. */
  format: (n: number) => string;
  unit: string;
  delta: TrendDelta;
  Icon: LucideIcon;
  colors: GradientPair;
  tint: TintKey;
  sparkPoints: number[];
  sparkId: string;
  index: number;
  onPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

/** Weekly metric tile: icon, count-up value, week-over-week delta, sparkline. */
export function TrendMetricCard({
  label,
  countValue,
  format,
  unit,
  delta,
  Icon,
  colors,
  tint,
  sparkPoints,
  sparkId,
  index,
  onPress,
  containerStyle,
}: TrendMetricCardProps) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();

  // No baseline (first week): neutral indicator instead of a misleading
  // up/down arrow. With a baseline the icon stays TrendingUp; only the
  // colour signals direction (existing behaviour).
  const deltaColor = !delta.hasBaseline
    ? t.textTertiary
    : delta.positive
      ? t.success
      : t.primaryText;
  const DeltaIcon = !delta.hasBaseline ? Minus : TrendingUp;
  const pillBg = delta.hasBaseline
    ? withAlpha(delta.positive ? t.success : t.primary, isDark ? 0.16 : 0.1)
    : t.surface2;

  return (
    <ThemedPressableCard
      onPress={onPress}
      index={index}
      tint={tint}
      containerStyle={containerStyle}
      style={styles.card}
      accessibilityLabel={`${label}: ${format(countValue)} ${unit}, ${delta.label}`}
      accessibilityHint="Opens the detailed report">
      <View style={styles.top}>
        <IconChip Icon={Icon} variant="gradient" colors={colors} size={32} />
        <ChevronRight color={t.textTertiary} size={16} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.valueRow}>
          <AnimatedNumber
            value={countValue}
            format={format}
            delay={120 + index * 60}
            style={styles.value}
            numberOfLines={1}
          />
          <Text style={styles.unit} numberOfLines={1}>
            {unit}
          </Text>
        </View>
      </View>
      <Sparkline points={sparkPoints} colors={colors} id={sparkId} delay={200 + index * 80} />
      <View style={[styles.deltaPill, { backgroundColor: pillBg }]}>
        <DeltaIcon size={11} color={deltaColor} />
        <Text style={[styles.deltaText, { color: deltaColor }]} numberOfLines={1}>
          {delta.label}
        </Text>
      </View>
    </ThemedPressableCard>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    padding: 14,
    gap: 10,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copy: {
    gap: 2,
  },
  label: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  value: {
    ...typeScale.title1,
    fontWeight: '800',
    color: t.text,
    flexShrink: 1,
  },
  unit: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  deltaText: {
    ...typeScale.caption,
    fontSize: 11,
    fontWeight: '600',
    flexShrink: 1,
  },
}));
