import React, { useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Droplet, Droplets } from 'lucide-react-native';

import { formatNumber } from '../../utils/format';
import { toPercent } from '../../utils/health';
import { useReduceMotion } from '../auth/useReduceMotion';
import { ActivityRings, RingSpec } from '../activity/ActivityRings';
import { withAlpha } from '../activity/ringMath';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { IconBox } from '../common/IconBox';
import { AnimatedNumber } from '../themed/AnimatedNumber';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type WaterTrackerCardProps = {
  total: number;
  goal: number;
  presets: number[];
  onAdd: (amount: number) => void;
  delay?: number;
  /** Entrance stagger index; defaults to round(delay / 40). */
  index?: number;
};


type PresetChipProps = {
  amount: number;
  disabled: boolean;
  onPress: () => void;
};

function PresetChip({ amount, disabled, onPress }: PresetChipProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const flash = useRef(new Animated.Value(0)).current;
  const waterColor = t.rings.water.colors[0];

  const handlePress = () => {
    if (!reduceMotion) {
      flash.stopAnimation();
      flash.setValue(0);
      Animated.sequence([
        Animated.timing(flash, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(flash, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
    onPress();
  };

  return (
    <View style={styles.presetCell}>
      <AnimatedPressable
        onPress={handlePress}
        disabled={disabled}
        android_ripple={{ color: t.primarySoft }}
        accessibilityRole="button"
        accessibilityLabel={`Add ${amount} millilitres of water`}
        accessibilityState={{ disabled }}
        style={[styles.presetButton, disabled && styles.presetButtonDisabled]}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withAlpha(waterColor, 0.12), opacity: flash },
          ]}
        />
        <Droplet color={waterColor} size={14} />
        <Text style={[styles.presetLabel, { color: waterColor }]} numberOfLines={1}>
          +{amount} ml
        </Text>
      </AnimatedPressable>
    </View>
  );
}

export function WaterTrackerCard({
  total,
  goal,
  presets,
  onAdd,
  delay = 120,
  index,
}: WaterTrackerCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const isGoalMet = total >= goal;

  const rings = useMemo<RingSpec[]>(
    () => [
      {
        key: 'water',
        progress: goal > 0 ? total / goal : 0,
        ...t.rings.water,
      },
    ],
    [goal, t, total],
  );

  return (
    <ThemedCard index={index ?? Math.round(delay / 40)}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <IconBox colors={t.rings.water.colors} size={32}>
            <Droplets color="#FFFFFF" size={16} />
          </IconBox>
          <Text style={styles.label}>Water</Text>
        </View>
        <Text style={styles.headerMeta}>
          {formatNumber(total)} / {formatNumber(goal)} ml
        </Text>
      </View>

      <View style={styles.contentRow}>
        <View style={styles.metricCol}>
          <View style={styles.metricRow}>
            <AnimatedNumber value={total} format={formatNumber} style={styles.metric} />
            <Text style={styles.unit}>ml</Text>
          </View>
          <Text style={styles.sub}>
            {isGoalMet
              ? 'Daily goal reached'
              : `${formatNumber(Math.max(0, goal - total))} ml to go`}
          </Text>
        </View>
        <ActivityRings
          rings={rings}
          size={84}
          strokeWidth={10}
          gap={0}
          maxLaps={2}
          accessibilityLabel={`Water ${total} of ${goal} millilitres`}>
          <Text style={styles.ringPct}>{toPercent(total, goal)}%</Text>
        </ActivityRings>
      </View>

      <View style={styles.presetRow}>
        {presets.map(amount => (
          <PresetChip
            key={amount}
            amount={amount}
            disabled={isGoalMet}
            onPress={() => onAdd(amount)}
          />
        ))}
      </View>
      {isGoalMet ? <Text style={styles.goalReached}>Goal reached</Text> : null}
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  headerMeta: {
    ...typeScale.footnote,
    color: t.textSecondary,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metric: {
    ...typeScale.title1,
    color: t.text,
  },
  unit: {
    ...typeScale.callout,
    color: t.textTertiary,
  },
  sub: {
    ...typeScale.footnote,
    color: t.textSecondary,
  },
  ringPct: {
    ...typeScale.headline,
    fontWeight: '700',
    color: t.text,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetCell: {
    flex: 1,
  },
  presetButton: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: t.surface2,
    overflow: 'hidden',
  },
  presetButtonDisabled: {
    opacity: 0.45,
  },
  presetLabel: {
    ...typeScale.callout,
    fontWeight: '700',
  },
  goalReached: {
    ...typeScale.caption,
    color: t.success,
    textAlign: 'center',
    marginTop: -6,
  },
}));
