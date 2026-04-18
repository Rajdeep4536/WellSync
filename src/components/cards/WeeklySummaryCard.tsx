import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';
import { AnimatedCard } from '../common/AnimatedCard';

type WeeklySummaryCardProps = {
  title: string;
  value: string;
  delta: string;
  icon: LucideIcon;
  colors: [string, string];
};

export function WeeklySummaryCard({
  title,
  value,
  delta,
  icon: Icon,
  colors,
}: WeeklySummaryCardProps) {
  return (
    <AnimatedCard style={styles.card}>
      <LinearGradient colors={colors} style={styles.iconWrap}>
        <Icon color={theme.palette.text} size={16} />
      </LinearGradient>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.delta}>{delta}</Text>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  title: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
  },
  value: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: theme.typography.title,
    marginTop: 2,
  },
  delta: {
    color: theme.palette.success,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.xs,
  },
});
