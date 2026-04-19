import { ChevronRight, Plus, Scale, TrendingDown } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';

import { ActivitySummaryCard } from '../../../components/cards/ActivitySummaryCard';
import { HealthScoreCard } from '../../../components/cards/HealthScoreCard';
import { StepsCard } from '../../../components/cards/StepsCard';
import { StreakCard } from '../../../components/cards/StreakCard';
import { WaterTrackerCard } from '../../../components/cards/WaterTrackerCard';
import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { IconBox } from '../../../components/common/IconBox';
import { MobileCard } from '../../../components/common/MobileCard';
import { ProgressBar } from '../../../components/common/ProgressBar';
import { Screen } from '../../../components/common/Screen';
import { useAuth } from '../../../context/AuthContext';
import { useDashboardData } from '../../../services/healthSelectors';
import { isBackgroundStepTrackingEnabled, startBackgroundStepTracking } from '../../../services/stepService';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { toDayLabel } from '../../../utils/date';
import { showErrorAlert } from '../../../utils/userFeedback';

// Match the reference UI: three quick-add buttons.
const WATER_PRESETS = [200, 250, 300];

const STREAK_BADGES = [
  { id: '7d', label: '7 Days', emoji: '🔥', unlocked: true },
  { id: '14d', label: '14 Days', emoji: '⚡', unlocked: true },
  { id: '30d', label: '30 Days', emoji: '🏆', unlocked: true },
  { id: '60d', label: '60 Days', emoji: '💎', unlocked: true },
];

export function HomeScreen() {
  const { user } = useAuth();
  const {
    steps,
    water,
    stepGoal,
    waterGoal,
    score,
    streak,
    suggestion,
    calories,
    distanceKm,
    activeMinutes,
    weeklyEntries,
    addWater,
  } = useDashboardData();

  const weeklySteps = useMemo(
    () => weeklyEntries.map(e => e.steps),
    [weeklyEntries],
  );
  const weeklyLabels = useMemo(
    () => weeklyEntries.map(e => toDayLabel(e.date)),
    [weeklyEntries],
  );

  const handleAddWater = useCallback(
    (amount: number) => addWater(amount),
    [addWater],
  );
  const [showTrackingPrompt, setShowTrackingPrompt] = useState(false);
  const [enablingTracking, setEnablingTracking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const checkBackgroundTracking = async () => {
        if (Platform.OS !== 'android' || !user) {
          return;
        }
        const enabled = await isBackgroundStepTrackingEnabled();
        if (active) {
          setShowTrackingPrompt(!enabled);
        }
      };

      checkBackgroundTracking().catch(() => {});
      return () => {
        active = false;
      };
    }, [user]),
  );

  const handleEnableTracking = useCallback(async () => {
    if (enablingTracking) {
      return;
    }
    setEnablingTracking(true);
    try {
      const enabled = await startBackgroundStepTracking();
      if (enabled) {
        setShowTrackingPrompt(false);
        return;
      }
      showErrorAlert(
        'Please allow notification and activity access to keep step counting running in the background.',
        'Enable Background Tracking',
      );
    } catch {
      showErrorAlert(
        'Could not enable background tracking right now. Please try again.',
        'Enable Background Tracking',
      );
    } finally {
      setEnablingTracking(false);
    }
  }, [enablingTracking]);

  const showStreak = useHealthStore(state => state.preferences.showStreak);
  const targetWeight = useHealthStore(state => state.preferences.targetWeight);

  // Match the reference streak card values.
  const xpGoal = 3000;
  const streakXp = useMemo(() => {
    const clamped = Math.max(0, Math.min(60, streak));
    return Math.round((clamped / 60) * 2450);
  }, [streak]);
  const streakLevel = useMemo(() => Math.floor(Math.max(0, streak) / 20) + 1, [streak]);
  const weight = 72.5;
  const minWeight = 60;
  const maxWeight = 80;
  // Lower weight is better (toward the target), so progress fills as weight decreases.
  const weightProgress = useMemo(
    () =>
      Math.min(
        1,
        Math.max(0, (maxWeight - weight) / Math.max(1, maxWeight - targetWeight)),
      ),
    [maxWeight, targetWeight, weight],
  );
  const weightRemaining = targetWeight - weight;

  return (
    <>
      <Screen>
        <View style={styles.homeHeader}>
          <Text style={styles.homeHeaderTitle}>Today</Text>
          <View style={styles.caloriesPill}>
            <Text style={styles.caloriesEmoji}>🔥</Text>
            <Text style={styles.caloriesValue}>{calories.toLocaleString()} kcal</Text>
          </View>
        </View>

        <HealthScoreCard
          score={score}
          suggestion={suggestion}
          trendDelta={5}
        />

        <StepsCard
          steps={steps}
          goal={stepGoal}
          weeklySteps={weeklySteps}
          labels={weeklyLabels}
        />

        <ActivitySummaryCard
          calories={calories}
          distanceKm={distanceKm}
          activeMinutes={activeMinutes}
        />

        <WaterTrackerCard
          total={water}
          goal={waterGoal}
          presets={WATER_PRESETS}
          onAdd={handleAddWater}
        />

        <MobileCard style={styles.weightCard}>
          <View style={styles.weightHeader}>
            <View style={styles.weightTitleRow}>
              <IconBox colors={[theme.palette.cyan, '#1EDDA2']} size={36}>
                <Scale color={theme.palette.text} size={16} />
              </IconBox>
              <Text style={styles.weightTitle}>Weight</Text>
            </View>
            <View style={styles.weightDeltaPill}>
              <TrendingDown color={theme.palette.success} size={12} />
              <Text style={styles.weightDelta}>-0.5kg</Text>
            </View>
          </View>
          <View style={styles.weightRow}>
            <View style={styles.weightLeft}>
              <View style={styles.weightValueRow}>
                <Text style={styles.weightValue}>{weight.toFixed(1)}</Text>
                <Text style={styles.weightUnit}>kg</Text>
              </View>
              <Text style={styles.weightTarget}>Target: {targetWeight} kg</Text>
            </View>
            <View style={styles.weightRight}>
              <Text style={styles.weightRemainingValue}>
                {Math.abs(weightRemaining).toFixed(1)} kg
              </Text>
              <Text style={styles.weightRightLabel}>to go</Text>
            </View>
          </View>
          <ProgressBar
            progress={weightProgress}
            height={6}
            colors={[theme.palette.primary, theme.palette.accent]}
            style={styles.weightProgress}
          />
          <View style={styles.weightScaleRow}>
            <Text style={styles.weightScaleText}>{minWeight + 18} kg</Text>
            <Text style={styles.weightPercentText}>
              {Math.round(weightProgress * 100)}%
            </Text>
            <Text style={styles.weightScaleText}>{targetWeight} kg</Text>
          </View>
        </MobileCard>

        {showStreak ? (
          <StreakCard
            streak={streak}
            badges={STREAK_BADGES}
            level={streakLevel}
            xp={streakXp}
            xpGoal={xpGoal}
          />
        ) : null}

        <AnimatedPressable style={styles.widgetCta}>
          <LinearGradient
            colors={[theme.palette.surface, '#241A17']}
            style={styles.widgetGradient}>
            <View style={styles.widgetIcon}>
              <Plus color="#FFFFFF" size={14} />
            </View>
            <View style={styles.widgetCopy}>
              <Text style={styles.widgetTitle}>Add Home Widget</Text>
              <Text style={styles.widgetSub}>Customize your health stats</Text>
            </View>
            <ChevronRight color={theme.palette.textMuted} size={16} />
          </LinearGradient>
        </AnimatedPressable>
      </Screen>

      <Modal
        visible={showTrackingPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTrackingPrompt(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Keep counting steps all day</Text>
            <Text style={styles.modalBody}>
              Turn on background tracking so your steps continue counting even when the app is
              closed. You will see a small notification while tracking is active.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.modalSecondary]}
                onPress={() => setShowTrackingPrompt(false)}>
                <Text style={styles.modalSecondaryText}>Not now</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalPrimary]}
                onPress={handleEnableTracking}
                disabled={enablingTracking}>
                {enablingTracking ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryText}>Enable</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  homeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  homeHeaderTitle: {
    color: theme.palette.text,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
  },
  caloriesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  caloriesEmoji: {
    fontSize: 14,
  },
  caloriesValue: {
    color: theme.palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  weightCard: {
    padding: theme.spacing.md,
  },
  weightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  weightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  weightTitle: {
    color: theme.palette.textMuted,
    fontWeight: '600',
  },
  weightDeltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(49, 170, 64, 0.18)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  weightDelta: {
    color: theme.palette.success,
    fontSize: 12,
    fontWeight: '700',
  },
  weightTarget: {
    color: theme.palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    gap: 10,
  },
  weightLeft: {
    flex: 1,
    minWidth: 0,
  },
  weightValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  weightValue: {
    color: theme.palette.text,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
  },
  weightUnit: {
    color: theme.palette.textMuted,
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 4,
  },
  weightRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  weightRemainingValue: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
  weightRightLabel: {
    color: theme.palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  weightProgress: {
    marginBottom: 8,
  },
  weightScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weightScaleText: {
    color: theme.palette.textMuted,
    fontSize: 11,
  },
  weightPercentText: {
    color: theme.palette.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  widgetCta: {
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
  },
  widgetGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.palette.border,
    borderRadius: theme.radius.lg,
  },
  widgetIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.primary,
  },
  widgetCopy: {
    flex: 1,
  },
  widgetTitle: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  widgetSub: {
    color: theme.palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  modalTitle: {
    color: theme.palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  modalBody: {
    color: theme.palette.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    justifyContent: 'flex-end',
  },
  modalButton: {
    minHeight: 42,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  modalSecondary: {
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },
  modalPrimary: {
    backgroundColor: theme.palette.primary,
  },
  modalSecondaryText: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
