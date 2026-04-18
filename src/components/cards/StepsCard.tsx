import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Footprints } from 'lucide-react-native';

import { theme } from '../../theme';
import { formatNumber } from '../../utils/format';
import { toPercent } from '../../utils/health';
import { MiniBarChart } from '../charts/MiniBarChart';
import { AnimatedCard } from '../common/AnimatedCard';
import { IconBox } from '../common/IconBox';
import { ProgressBar } from '../common/ProgressBar';
import { UiBubble } from '../common/UiBubble';

type StepsCardProps = {
  steps: number;
  goal: number;
  weeklySteps: number[];
  labels: string[];
  delay?: number;
};

export function StepsCard({
  steps,
  goal,
  weeklySteps,
  labels,
  delay = 40,
}: StepsCardProps) {
  const progress = toPercent(steps, goal);

  return (
    <AnimatedCard delay={delay}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <IconBox colors={[theme.palette.primary, theme.palette.accent]}>
            <Footprints color={theme.palette.text} size={16} />
          </IconBox>
          <Text style={styles.label}>Steps</Text>
        </View>
        <UiBubble style={styles.badge}>
          <Text style={styles.badgeText}>{Math.round(progress)}% done</Text>
        </UiBubble>
      </View>
      <View style={styles.metricRow}>
        <Text style={styles.metric}>{formatNumber(steps)}</Text>
        <Text style={styles.goal}>/ {formatNumber(goal)}</Text>
      </View>
      <View style={styles.progressWrap}>
        <ProgressBar
          progress={progress / 100}
          height={10}
          colors={[theme.palette.primary, theme.palette.accent]}
          trackColor="#2C1414"
        />
      </View>
      <MiniBarChart
        data={weeklySteps}
        labels={labels}
        highlightIndex={labels.length - 1}
      />
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  label: {
    color: theme.palette.textMuted,
    fontWeight: '600',
  },
  badge: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  badgeText: {
    color: theme.palette.textMuted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.xs,
  },
  metric: {
    color: theme.palette.text,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '800',
  },
  goal: {
    color: theme.palette.textMuted,
    marginBottom: 0,
    fontSize: 14,
  },
  progressWrap: {
    width: '100%',
    marginBottom: theme.spacing.xs,
    alignSelf: 'stretch',
  },
});
