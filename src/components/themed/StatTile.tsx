import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { TintKey, typeScale } from '../../theme/tokens';
import { AnimatedNumber } from './AnimatedNumber';
import { IconChip } from './IconChip';
import { ThemedCard } from './ThemedCard';

type StatTileProps = {
  label: string;
  /** Number counts up (AnimatedNumber); a string renders as-is. */
  value: number | string;
  format?: (n: number) => string;
  unit?: string;
  caption?: string;
  Icon?: LucideIcon;
  /** Icon accent (#RRGGBB). */
  color?: string;
  tint?: TintKey;
  index?: number;
  /** Count-up delay (ms). */
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Compact metric card: icon chip, overline label, big value + unit. */
export function StatTile({
  label,
  value,
  format,
  unit,
  caption,
  Icon,
  color,
  tint,
  index = 0,
  delay = 0,
  style,
}: StatTileProps) {
  const styles = useStyles();
  return (
    <ThemedCard index={index} tint={tint} style={[styles.card, style]}>
      <View style={styles.top}>
        {Icon ? <IconChip Icon={Icon} color={color} size={30} /> : null}
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <View style={styles.valueRow}>
        {typeof value === 'number' ? (
          <AnimatedNumber value={value} format={format} delay={delay} style={styles.value} numberOfLines={1} />
        ) : (
          <Text style={styles.value} numberOfLines={1}>
            {value}
          </Text>
        )}
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      {caption ? (
        <Text style={styles.caption} numberOfLines={2}>
          {caption}
        </Text>
      ) : null}
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    gap: 10,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    ...typeScale.overline,
    color: t.textSecondary,
    flexShrink: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  value: {
    ...typeScale.title2,
    fontWeight: '800',
    color: t.text,
    flexShrink: 1,
  },
  unit: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  caption: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
}));
