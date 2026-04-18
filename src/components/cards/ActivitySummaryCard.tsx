import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock3, Flame, MapPin } from 'lucide-react-native';

import { theme } from '../../theme';
import {
  formatDistance,
  formatDuration,
  formatNumber,
} from '../../utils/format';
import { AnimatedCard } from '../common/AnimatedCard';
import { IconBox } from '../common/IconBox';

type ActivitySummaryCardProps = {
  calories: number;
  distanceKm: number;
  activeMinutes: number;
  delay?: number;
};

const stats = [
  { key: 'kcal', icon: Flame,  colors: ['#F97316', '#EF4444'] as [string, string] },
  { key: 'km',   icon: MapPin, colors: ['#3B82F6', '#22D3EE'] as [string, string] },
  { key: 'min',  icon: Clock3, colors: ['#22C55E', '#10B981'] as [string, string] },
];

export function ActivitySummaryCard({
  calories,
  distanceKm,
  activeMinutes,
  delay = 80,
}: ActivitySummaryCardProps) {
  const values = [
    formatNumber(calories),
    formatDistance(distanceKm),
    formatDuration(activeMinutes),
  ];

  return (
    <AnimatedCard delay={delay}>
      <Text style={styles.heading}>ACTIVITY SUMMARY</Text>
      <View style={styles.row}>
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <View key={stat.key} style={styles.item}>
              <IconBox colors={stat.colors}>
                <Icon color={theme.palette.text} size={16} />
              </IconBox>
              <Text style={styles.value}>{values[index]}</Text>
              <Text style={styles.caption}>{stat.key}</Text>
            </View>
          );
        })}
      </View>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
    fontWeight: '700',
    marginBottom: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.palette.surfaceMuted,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  value: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: 22,
    lineHeight: 26,
  },
  caption: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
    textTransform: 'uppercase',
  },
});
