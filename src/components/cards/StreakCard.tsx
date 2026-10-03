import React from 'react';
import { Text, View } from 'react-native';
import { Flame, Star, Trophy } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { IconBox } from '../common/IconBox';
import { ProgressBar } from '../common/ProgressBar';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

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
  /** Entrance stagger index; defaults to round(delay / 40). */
  index?: number;
};

const MAX_TILES = 4;

export function StreakCard({
  streak,
  badges,
  level,
  xp,
  xpGoal,
  delay = 240,
  index,
}: StreakCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const unlocked = badges.filter(badge => badge.unlocked);
  const tiles = badges.slice(0, MAX_TILES);

  return (
    <ThemedCard index={index ?? Math.round(delay / 40)} tint="streak">
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <IconBox colors={[t.warning, t.accent]} size={36}>
            <Flame color="#FFFFFF" size={18} />
          </IconBox>
          <View>
            <Text style={styles.metric}>{streak} day streak</Text>
            <Text style={styles.level}>Level {level}</Text>
          </View>
        </View>
        <View style={styles.trophyRow}>
          <Trophy color={t.warning} size={14} />
          <Text style={styles.trophyText}>{unlocked.length} badges</Text>
        </View>
      </View>

      <View style={styles.badgeRow}>
        {tiles.map(badge =>
          badge.unlocked ? (
            <LinearGradient
              key={badge.id}
              colors={[t.warning, t.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tileRing}>
              <View style={styles.tileInner}>
                <Text style={styles.tileEmoji}>{badge.emoji}</Text>
                <Text style={styles.tileLabel} numberOfLines={1}>
                  {badge.label}
                </Text>
              </View>
            </LinearGradient>
          ) : (
            <View key={badge.id} style={[styles.tileRing, styles.tileLocked]}>
              <View style={styles.tileInner}>
                <Text style={[styles.tileEmoji, styles.lockedEmoji]}>{badge.emoji}</Text>
                <Text style={styles.tileLabel} numberOfLines={1}>
                  {badge.label}
                </Text>
              </View>
            </View>
          ),
        )}
      </View>

      <Text style={styles.subtitle}>
        {Math.max(0, 60 - streak)} days to 60 day milestone
      </Text>

      <View style={styles.progressBlock}>
        <View style={styles.progressHeader}>
          <View style={styles.progressLabel}>
            <Star color={t.warning} size={12} />
            <Text style={styles.progressLabelText}>Experience</Text>
          </View>
          <Text style={styles.progressMeta}>
            {xp} / {xpGoal} XP
          </Text>
        </View>
        <ProgressBar
          progress={xp / xpGoal}
          height={6}
          colors={[t.purple, t.primary]}
          trackColor={t.surface3}
        />
      </View>
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  metric: {
    ...typeScale.title2,
    color: t.text,
  },
  level: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.primaryText,
    marginTop: 1,
  },
  trophyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trophyText: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tileRing: {
    flex: 1,
    borderRadius: 16,
    padding: 1.5,
  },
  tileLocked: {
    backgroundColor: t.separator,
  },
  tileInner: {
    borderRadius: 14.5,
    backgroundColor: t.surface,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 2,
  },
  tileEmoji: {
    fontSize: 18,
    lineHeight: 22,
  },
  lockedEmoji: {
    opacity: 0.35,
  },
  tileLabel: {
    ...typeScale.caption,
    fontSize: 11,
    color: t.textSecondary,
  },
  subtitle: {
    ...typeScale.footnote,
    color: t.textSecondary,
    marginTop: -4,
  },
  progressBlock: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressLabelText: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  progressMeta: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.text,
  },
}));
