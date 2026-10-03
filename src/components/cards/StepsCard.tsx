import React from 'react';
import { Text, View } from 'react-native';
import { Footprints } from 'lucide-react-native';

import { formatNumber } from '../../utils/format';
import { toPercent } from '../../utils/health';
import { MiniBarChart } from '../charts/MiniBarChart';
import { IconBox } from '../common/IconBox';
import { ProgressBar } from '../common/ProgressBar';
import { UiBubble } from '../common/UiBubble';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type StepsCardProps = {
  steps: number;
  goal: number;
  weeklySteps: number[];
  labels: string[];
  delay?: number;
  /** Entrance stagger index; defaults to round(delay / 40). */
  index?: number;
};

export function StepsCard({
  steps,
  goal,
  weeklySteps,
  labels,
  delay = 40,
  index,
}: StepsCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const progress = toPercent(steps, goal);

  return (
    <ThemedCard index={index ?? Math.round(delay / 40)}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <IconBox colors={t.rings.steps.colors} size={32}>
            <Footprints color="#FFFFFF" size={16} />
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
      <ProgressBar
        progress={progress / 100}
        height={10}
        colors={t.rings.steps.colors}
        trackColor={t.rings.steps.trackColor}
      />
      <View style={styles.weekBlock}>
        <Text style={styles.overline}>This week</Text>
        <MiniBarChart
          data={weeklySteps}
          labels={labels}
          highlightIndex={labels.length - 1}
          barColor={t.surface3}
          goalColors={t.rings.active.colors}
          highlightColors={t.rings.steps.colors}
          labelColor={t.textTertiary}
          labelActiveColor={t.text}
        />
      </View>
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    ...typeScale.headline,
    color: t.text,
  },
  badge: {
    minHeight: 30,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.primaryText,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: -4,
  },
  metric: {
    ...typeScale.title1,
    color: t.text,
  },
  goal: {
    ...typeScale.callout,
    color: t.textTertiary,
  },
  weekBlock: {
    gap: 10,
    marginTop: 2,
  },
  overline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
}));
