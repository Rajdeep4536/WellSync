import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Droplets, Flame, Footprints, Star, Trophy } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';
import { AnimatedCard } from '../common/AnimatedCard';
import { IconBox } from '../common/IconBox';
import { ProgressBar } from '../common/ProgressBar';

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

// Colored badge icons shown on the right side of the Streak card. Order and
// colors match the reference design — swap or extend as new milestones ship.
const BADGE_TILES: Array<{
  key: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  color: string;
  bg: string;
}> = [
  { key: 'steps', Icon: Footprints, color: '#FFFFFF', bg: '#2E6BFF' },
  { key: 'water', Icon: Droplets, color: '#FFFFFF', bg: '#22B8DB' },
  { key: 'fire', Icon: Flame, color: '#FFFFFF', bg: '#F97316' },
];

export function StreakCard({
  streak,
  badges,
  level,
  xp,
  xpGoal,
  delay = 240,
}: StreakCardProps) {
  const unlocked = badges.filter(badge => badge.unlocked);
  const extra = Math.max(0, unlocked.length - BADGE_TILES.length);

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
          <View style={styles.trophyRow}>
            <Trophy color="#FACC15" size={14} />
            <Text style={styles.trophyText}>{unlocked.length} badges</Text>
          </View>
        </View>
        <View style={styles.metricRow}>
          <View style={styles.metricLeft}>
            <View style={styles.metricValueRow}>
              <Text style={styles.metric}>{streak}</Text>
              <Text style={styles.metricUnit}>days</Text>
            </View>
            <Text style={styles.subtitle}>
              {Math.max(0, 60 - streak)} days to 60 day milestone
            </Text>
          </View>
          <View style={styles.badgeRow}>
            {BADGE_TILES.map(tile => {
              const TileIcon = tile.Icon;
              return (
                <View
                  key={tile.key}
                  style={[styles.badgeTile, { backgroundColor: tile.bg }]}>
                  <TileIcon size={12} color={tile.color} />
                </View>
              );
            })}
            {extra > 0 ? (
              <View style={[styles.badgeTile, styles.badgeTileMore]}>
                <Text style={styles.moreText}>+{extra}</Text>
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
  trophyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trophyText: {
    color: theme.palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.md,
  },
  metricLeft: {
    flex: 1,
    minWidth: 0,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  metric: {
    color: theme.palette.primary,
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '800',
  },
  metricUnit: {
    color: theme.palette.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  subtitle: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeTile: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTileMore: {
    backgroundColor: theme.palette.surfaceSoft,
    paddingHorizontal: 4,
  },
  moreText: {
    color: theme.palette.textSoft,
    fontSize: 10,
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
