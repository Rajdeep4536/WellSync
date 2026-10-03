import React from 'react';
import { Text, View } from 'react-native';
import { Flame, MapPin, Timer, type LucideIcon } from 'lucide-react-native';

import { formatNumber } from '../../utils/format';
import { IconBox } from '../common/IconBox';
import { AnimatedNumber } from '../themed/AnimatedNumber';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { TintKey, typeScale } from '../../theme/tokens';

type ActivitySummaryCardProps = {
  calories: number;
  distanceKm: number;
  activeMinutes: number;
  delay?: number;
  /** Entrance stagger index; defaults to round(delay / 40). */
  index?: number;
};

type Tile = {
  key: string;
  label: string;
  Icon: LucideIcon;
  tint: TintKey;
  colors: [string, string];
  value: number;
  format: (n: number) => string;
  unit: string;
};

export function ActivitySummaryCard({
  calories,
  distanceKm,
  activeMinutes,
  delay = 80,
  index,
}: ActivitySummaryCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();

  const tiles: Tile[] = [
    {
      key: 'kcal',
      label: 'Calories',
      Icon: Flame,
      tint: 'calories',
      colors: [t.accent, '#FF5E3A'],
      value: calories,
      format: formatNumber,
      unit: 'kcal',
    },
    {
      key: 'km',
      label: 'Distance',
      Icon: MapPin,
      tint: 'water',
      colors: t.rings.water.colors,
      // Animate tenths so the decimal counts up smoothly.
      value: Math.round(distanceKm * 10),
      format: n => formatNumber(n / 10),
      unit: 'km',
    },
    {
      key: 'min',
      label: 'Active',
      Icon: Timer,
      tint: 'active',
      colors: t.rings.active.colors,
      value: activeMinutes,
      format: n => `${Math.round(n)}`,
      unit: 'min',
    },
  ];

  return (
    <ThemedCard index={index ?? Math.round(delay / 40)}>
      <Text style={styles.heading}>Activity summary</Text>
      <View style={styles.row}>
        {tiles.map(tile => {
          const Icon = tile.Icon;
          return (
            <View
              key={tile.key}
              style={[styles.item, { backgroundColor: t.tint[tile.tint] }]}>
              <IconBox colors={tile.colors} size={32}>
                <Icon color="#FFFFFF" size={16} />
              </IconBox>
              <View style={styles.valueRow}>
                <AnimatedNumber
                  value={tile.value}
                  format={tile.format}
                  style={styles.value}
                  numberOfLines={1}
                />
                <Text style={styles.unit} numberOfLines={1}>
                  {tile.unit}
                </Text>
              </View>
              <Text style={styles.caption}>{tile.label}</Text>
            </View>
          );
        })}
      </View>
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  heading: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 8,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    maxWidth: '100%',
  },
  value: {
    ...typeScale.title2,
    color: t.text,
    flexShrink: 1,
  },
  unit: {
    ...typeScale.caption,
    fontWeight: '600',
    color: t.textSecondary,
  },
  caption: {
    ...typeScale.caption,
    color: t.textSecondary,
    marginTop: -6,
  },
}));
