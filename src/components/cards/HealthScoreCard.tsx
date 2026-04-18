import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkles, TrendingUp } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';
import { CircularProgress } from '../charts/CircularProgress';
import { AnimatedCard } from '../common/AnimatedCard';
import { IconBox } from '../common/IconBox';
import { UiBubble } from '../common/UiBubble';

type HealthScoreCardProps = {
  score: number;
  suggestion: string;
  trendDelta?: number;
  delay?: number;
};

export function HealthScoreCard({
  score,
  suggestion,
  trendDelta = 0,
  delay = 0,
}: HealthScoreCardProps) {
  const scoreLabel = score >= 80 ? 'Great' : score >= 60 ? 'Good' : 'Improving';
  const isPositiveTrend = trendDelta >= 0;

  return (
    <AnimatedCard delay={delay}>
      <LinearGradient
        colors={[theme.palette.surface, '#241A17']}
        style={styles.gradient}>
        <View style={styles.row}>
          <View style={styles.content}>
            <View style={styles.labelRow}>
              <IconBox colors={[theme.palette.primary, theme.palette.accent]}>
                <Sparkles color={theme.palette.text} size={16} />
              </IconBox>
              <Text style={styles.label}>Health Score</Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.score}>{score}</Text>
              <Text style={styles.total}>/100</Text>
            </View>
            <View style={styles.trendRow}>
              <Text style={styles.good}>{scoreLabel}</Text>
              <View style={styles.delta}>
                <TrendingUp size={14} color={theme.palette.success} />
                <Text
                  style={[
                    styles.deltaText,
                    { color: isPositiveTrend ? theme.palette.success : theme.palette.red },
                  ]}>
                  {isPositiveTrend ? '+' : ''}
                  {trendDelta}
                </Text>
              </View>
            </View>
          </View>
          <CircularProgress value={score} gradientId="scoreGradient" />
        </View>
        <UiBubble style={styles.suggestionBox} align="start">
          <Text style={styles.suggestionTitle}>SMART SUGGESTION</Text>
          <Text style={styles.suggestion}>{suggestion}</Text>
        </UiBubble>
      </LinearGradient>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: theme.radius.lg,
    margin: -theme.spacing.md,
    padding: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  content: {
    flex: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  score: {
    color: theme.palette.primary,
    fontSize: theme.typography.hero,
    fontWeight: '800',
  },
  total: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.title,
    marginBottom: 4,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  good: {
    color: theme.palette.textSoft,
    fontWeight: '700',
  },
  delta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deltaText: {
    color: theme.palette.success,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  suggestionBox: {
    marginTop: theme.spacing.md,
    borderRadius: 18,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  suggestionTitle: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
    fontWeight: '700',
    lineHeight: 15,
    marginBottom: 6,
  },
  suggestion: {
    color: theme.palette.text,
    fontSize: 13,
    lineHeight: 19,
  },
});
