import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';

import { ActivityRings, RingSpec } from '../activity/ActivityRings';
import { withAlpha } from '../activity/ringMath';
import { IconBox } from '../common/IconBox';
import { UiBubble } from '../common/UiBubble';
import { AnimatedNumber } from '../themed/AnimatedNumber';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type HealthScoreCardProps = {
  score: number;
  suggestion: string;
  trendDelta?: number;
  delay?: number;
  /** Entrance stagger index; defaults to round(delay / 40). */
  index?: number;
};


export function HealthScoreCard({
  score,
  suggestion,
  trendDelta = 0,
  delay = 0,
  index,
}: HealthScoreCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const scoreLabel = score >= 80 ? 'Great' : score >= 60 ? 'Good' : 'Improving';
  const isPositiveTrend = trendDelta >= 0;
  const trendColor = isPositiveTrend ? t.success : t.primary;

  const rings = useMemo<RingSpec[]>(
    () => [
      {
        key: 'score',
        progress: score / 100,
        colors: t.scoreGradient,
        lapColors: t.scoreGradient,
        trackColor: t.surface3,
      },
    ],
    [score, t],
  );

  return (
    <ThemedCard index={index ?? Math.round(delay / 40)}>
      <View style={styles.row}>
        <View style={styles.content}>
          <View style={styles.labelRow}>
            <IconBox colors={t.scoreGradient} size={32}>
              <Sparkles color="#FFFFFF" size={16} />
            </IconBox>
            <Text style={styles.label}>Health score</Text>
          </View>
          <View style={styles.trendRow}>
            <Text style={styles.status}>{scoreLabel}</Text>
            <View style={[styles.delta, { backgroundColor: withAlpha(trendColor, 0.12) }]}>
              <Text style={[styles.deltaText, { color: trendColor }]}>
                {isPositiveTrend ? '▲' : '▼'} {isPositiveTrend ? '+' : ''}
                {trendDelta}
              </Text>
            </View>
          </View>
        </View>
        <ActivityRings
          rings={rings}
          size={76}
          strokeWidth={9}
          gap={0}
          maxLaps={1}
          glow={false}
          accessibilityLabel={`Health score ${score} out of 100, ${scoreLabel}`}>
          <AnimatedNumber value={score} style={styles.score} />
        </ActivityRings>
      </View>
      <UiBubble style={styles.suggestionBox} align="start">
        <Text style={styles.suggestionTitle}>SMART SUGGESTION</Text>
        <Text style={styles.suggestion}>{suggestion}</Text>
      </UiBubble>
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    ...typeScale.headline,
    color: t.text,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  status: {
    ...typeScale.title2,
    color: t.text,
  },
  delta: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  deltaText: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  score: {
    ...typeScale.headline,
    fontWeight: '800',
    color: t.text,
  },
  suggestionBox: {
    borderRadius: 18,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  suggestionTitle: {
    ...typeScale.overline,
    color: t.primaryText,
    marginBottom: 4,
  },
  suggestion: {
    ...typeScale.footnote,
    fontWeight: '400',
    lineHeight: 19,
    color: t.text,
  },
}));
