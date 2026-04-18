import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame, Star, Trophy } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';
import { AnimatedCard } from '../common/AnimatedCard';
import { IconBox } from '../common/IconBox';
import { ProgressBar } from '../common/ProgressBar';
import { UiBubble } from '../common/UiBubble';

type Badge = {
  id: string;
  label: string;
  emoji: string;
  unlocked: boolean;
};

type StreakCardProps = {
  streak: number;
  badges: Badge[];
  level: number;
  xp: number;
  xpGoal: number;
  delay?: number;
};

export function StreakCard({
  streak,
  badges,
  level,
  xp,
  xpGoal,
  delay = 240,
}: StreakCardProps) {
  const unlocked = badges.filter(badge => badge.unlocked);
  const maxShown = 4;
  const shown = unlocked.slice(0, maxShown);
  const remaining = Math.max(0, unlocked.length - maxShown);

  return (
    <AnimatedCard delay={delay}>
      <LinearGradient
        colors={[theme.palette.surface, '#281810']}
        style={styles.gradient}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <IconBox colors={[theme.palette.primary, theme.palette.accent]}>
              <Flame color={theme.palette.text} size={16} />
            </IconBox>
            <View>
              <Text style={styles.label}>Streak</Text>
              <Text style={styles.level}>Level {level}</Text>
            </View>
          </View>
          <UiBubble style={styles.badgePill}>
            <Trophy color="#FACC15" size={14} />
            <Text style={styles.badgePillText}>{unlocked.length} badges</Text>
          </UiBubble>
        </View>
        <View style={styles.metricRow}>
          <View>
            <Text style={styles.metric}>{streak} days</Text>
            <Text style={styles.subtitle}>
              {Math.max(0, 60 - streak)} days to 60 day milestone
            </Text>
          </View>
          <View style={styles.badgeStack}>
            {shown.map(badge => (
              <View key={badge.id} style={styles.badgeChip}>
                <Text>{badge.emoji}</Text>
              </View>
            ))}
            {remaining > 0 ? (
              <View style={styles.badgeChip}>
                <Text style={styles.moreText}>+{remaining}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.progressHeader}>
          <View style={styles.progressLabel}>
            <Star color="#FACC15" size={12} />
            <Text style={styles.progressLabelText}>EXPERIENCE</Text>
          </View>
          <Text style={styles.progressMeta}>
            {xp} / {xpGoal} XP
          </Text>
        </View>
        <ProgressBar
          progress={xp / xpGoal}
          height={6}
          colors={[theme.palette.primary, theme.palette.accent]}
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  label: {
    color: theme.palette.textMuted,
    fontWeight: '600',
  },
  level: {
    color: theme.palette.primary,
    fontSize: theme.typography.micro,
    fontWeight: '700',
    marginTop: 2,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  badgePillText: {
    color: theme.palette.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  metric: {
    color: theme.palette.primary,
    fontSize: theme.typography.heading,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
    marginTop: 4,
  },
  badgeStack: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  badgeChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
    marginLeft: -8,
    borderWidth: 2,
    borderColor: theme.palette.surface,
  },
  moreText: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
    fontWeight: '700',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  progressLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressLabelText: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.micro,
    fontWeight: '700',
  },
  progressMeta: {
    color: theme.palette.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
});
