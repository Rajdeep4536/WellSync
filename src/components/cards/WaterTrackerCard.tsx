import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Droplets } from 'lucide-react-native';

import { theme } from '../../theme';
import { formatNumber } from '../../utils/format';
import { toPercent } from '../../utils/health';
import { CircularProgress } from '../charts/CircularProgress';
import { AnimatedCard } from '../common/AnimatedCard';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { IconBox } from '../common/IconBox';

type WaterTrackerCardProps = {
  total: number;
  goal: number;
  presets: number[];
  onAdd: (amount: number) => void;
  delay?: number;
};

export function WaterTrackerCard({
  total,
  goal,
  presets,
  onAdd,
  delay = 120,
}: WaterTrackerCardProps) {
  const isGoalMet = total >= goal;

  return (
    <AnimatedCard delay={delay}>
      <View style={styles.titleRow}>
        <IconBox colors={[theme.palette.blue, theme.palette.cyan]}>
          <Droplets color={theme.palette.text} size={16} />
        </IconBox>
        <Text style={styles.label}>Water Intake</Text>
      </View>
      <View style={styles.contentRow}>
        <View style={styles.topRow}>
          <View style={styles.metricRow}>
            <Text style={styles.metric}>{formatNumber(total)}</Text>
            <Text style={styles.goal}>/ {formatNumber(goal)} ml</Text>
          </View>
          <View style={styles.progressWrap}>
            <CircularProgress
              value={toPercent(total, goal)}
              size={80}
              strokeWidth={7}
              gradientId="waterGradient"
              colors={[theme.palette.blue, theme.palette.cyan]}
              centerIcon={<Droplets color={theme.palette.cyan} size={22} />}
              showValue={false}
            />
          </View>
        </View>
        <View style={styles.presetRow}>
          {presets.map(amount => (
            <AnimatedPressable
              key={amount}
              onPress={() => onAdd(amount)}
              disabled={isGoalMet}
              style={{
                ...styles.presetButton,
                ...(isGoalMet ? styles.presetButtonDisabled : {}),
              }}>
              <Text style={styles.presetLabel} numberOfLines={1}>
                +{amount}
              </Text>
            </AnimatedPressable>
          ))}
        </View>
      </View>
    </AnimatedCard>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xxs,
  },
  label: {
    color: theme.palette.textMuted,
    fontWeight: '600',
  },
  contentRow: {
    gap: theme.spacing.xxs,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 0,
  },
  progressWrap: {
    width: 80,
    minHeight: 80,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 0,
  },
  metric: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: 40,
    lineHeight: 44,
  },
  goal: {
    color: theme.palette.textMuted,
    marginBottom: 0,
    fontSize: 14,
  },
  presetRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  presetButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: theme.palette.surfaceMuted,
  },
  presetButtonDisabled: {
    opacity: 0.45,
  },
  presetLabel: {
    color: theme.palette.text,
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
