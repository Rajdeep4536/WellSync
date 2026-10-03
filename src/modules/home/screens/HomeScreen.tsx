import {
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  Plus,
  Scale,
  Timer,
  TrendingDown,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';

import { ActivityRings, RingSpec } from '../../../components/activity/ActivityRings';
import { RingLegend, RingLegendItem } from '../../../components/activity/RingLegend';
import { gapFor, sizeFor, strokeFor, withAlpha } from '../../../components/activity/ringMath';
import { useReduceMotion } from '../../../components/auth/useReduceMotion';
import { ActivitySummaryCard } from '../../../components/cards/ActivitySummaryCard';
import { HealthScoreCard } from '../../../components/cards/HealthScoreCard';
import { StepsCard } from '../../../components/cards/StepsCard';
import { StreakCard } from '../../../components/cards/StreakCard';
import { WaterTrackerCard } from '../../../components/cards/WaterTrackerCard';
import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { IconBox } from '../../../components/common/IconBox';
import { ProgressBar } from '../../../components/common/ProgressBar';
import { AnimatedNumber } from '../../../components/themed/AnimatedNumber';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { useEntrance } from '../../../components/themed/useEntrance';
import { useAuth } from '../../../context/AuthContext';
import type { AppRootStackParamList } from '../../../navigation/types';
import { useDashboardData } from '../../../services/healthSelectors';
import { isBackgroundStepTrackingEnabled, startBackgroundStepTracking } from '../../../services/stepService';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { toDayLabel } from '../../../utils/date';
import { formatNumber } from '../../../utils/format';
import { appAlert } from '../../../utils/feedback';
import { ACTIVE_MINUTES_GOAL } from '../constants';

// Match the reference UI: three quick-add buttons.
const WATER_PRESETS = [200, 250, 300];

const STREAK_BADGES = [
  { id: '7d', label: '7 Days', emoji: '🔥', unlocked: true },
  { id: '14d', label: '14 Days', emoji: '⚡', unlocked: true },
  { id: '30d', label: '30 Days', emoji: '🏆', unlocked: true },
  { id: '60d', label: '60 Days', emoji: '💎', unlocked: true },
];

// Home lives inside MainTabs; navigate() bubbles up to the root stack.
type RootNav = NativeStackNavigationProp<AppRootStackParamList>;

export function HomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<RootNav>();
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
      appAlert(
        'Enable Background Tracking',
        'Please allow notification and activity access to keep step counting running in the background.',
        undefined,
        { variant: 'warning' },
      );
    } catch {
      appAlert(
        'Enable Background Tracking',
        'Could not enable background tracking right now. Please try again.',
        undefined,
        { variant: 'error' },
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

  // ---- Presentation only (theme, rings, motion) ----
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const headerEntrance = useEntrance(0, reduceMotion);
  const ctaEntrance = useEntrance(8, reduceMotion);

  const ringSize = sizeFor(width);
  const stepsProgress = stepGoal > 0 ? steps / stepGoal : 0;
  const waterProgress = waterGoal > 0 ? water / waterGoal : 0;
  const activeProgress = activeMinutes / ACTIVE_MINUTES_GOAL;

  const ringSpecs = useMemo<RingSpec[]>(
    () => [
      { key: 'steps', progress: stepGoal > 0 ? steps / stepGoal : 0, ...t.rings.steps },
      { key: 'water', progress: waterGoal > 0 ? water / waterGoal : 0, ...t.rings.water },
      { key: 'active', progress: activeMinutes / ACTIVE_MINUTES_GOAL, ...t.rings.active },
    ],
    [steps, stepGoal, water, waterGoal, activeMinutes, t],
  );

  const ringsLabel =
    `Steps ${formatNumber(steps)} of ${formatNumber(stepGoal)}, ${Math.round(stepsProgress * 100)} percent. ` +
    `Water ${water} of ${waterGoal} millilitres, ${Math.round(waterProgress * 100)} percent. ` +
    `Active ${activeMinutes} of ${ACTIVE_MINUTES_GOAL} minutes, ${Math.round(activeProgress * 100)} percent.`;

  const legendItems = useMemo<RingLegendItem[]>(
    () => [
      {
        key: 'steps',
        label: 'Steps',
        Icon: Footprints,
        color: t.rings.steps.colors[0],
        value: steps,
        goal: stepGoal,
        unit: 'steps',
        format: formatNumber,
      },
      {
        key: 'water',
        label: 'Water',
        Icon: Droplets,
        color: t.rings.water.colors[0],
        value: water,
        goal: waterGoal,
        unit: 'ml',
        format: formatNumber,
      },
      {
        key: 'active',
        label: 'Active',
        Icon: Timer,
        color: t.rings.active.colors[0],
        value: activeMinutes,
        goal: ACTIVE_MINUTES_GOAL,
        unit: 'min',
        format: formatNumber,
      },
    ],
    [steps, stepGoal, water, waterGoal, activeMinutes, t],
  );

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Modal sheet: gentle scale-in each time it is shown.
  const sheetScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!showTrackingPrompt || reduceMotion) {
      sheetScale.setValue(1);
      return;
    }
    sheetScale.setValue(0.96);
    Animated.spring(sheetScale, {
      toValue: 1,
      damping: 16,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, sheetScale, showTrackingPrompt]);

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <Animated.View style={[styles.homeHeader, headerEntrance]}>
          <View style={styles.headerCopy}>
            <Text style={styles.headerDate}>{todayLabel}</Text>
            <Text style={styles.homeHeaderTitle}>Today</Text>
          </View>
          <View style={styles.caloriesPill}>
            <Flame color={t.caloriesPillText} size={14} />
            <AnimatedNumber
              value={calories}
              format={n => `${n.toLocaleString()} kcal`}
              style={styles.caloriesValue}
            />
          </View>
        </Animated.View>

        <ThemedCard variant="hero" index={1}>
          <View style={styles.heroTop}>
            <Text style={styles.heroOverline}>Activity</Text>
            <View style={styles.goalChip}>
              <Text style={styles.goalChipText}>Goal {formatNumber(stepGoal)} steps</Text>
            </View>
          </View>
          <View style={styles.ringsWrap}>
            <ActivityRings
              rings={ringSpecs}
              size={ringSize}
              strokeWidth={strokeFor(ringSize)}
              gap={gapFor(ringSize)}
              accessibilityLabel={ringsLabel}>
              <AnimatedNumber
                value={steps}
                format={formatNumber}
                style={[styles.ringValue, { fontSize: Math.round(ringSize * 0.095) }]}
              />
              <Text style={styles.ringCaption}>steps</Text>
            </ActivityRings>
          </View>
          <RingLegend items={legendItems} />
        </ThemedCard>

        <ActivitySummaryCard
          calories={calories}
          distanceKm={distanceKm}
          activeMinutes={activeMinutes}
          index={2}
        />

        <StepsCard
          steps={steps}
          goal={stepGoal}
          weeklySteps={weeklySteps}
          labels={weeklyLabels}
          index={3}
        />

        <WaterTrackerCard
          total={water}
          goal={waterGoal}
          presets={WATER_PRESETS}
          onAdd={handleAddWater}
          index={4}
        />

        <HealthScoreCard
          score={score}
          suggestion={suggestion}
          trendDelta={5}
          index={5}
        />

        <ThemedCard index={6}>
          <View style={styles.weightHeader}>
            <View style={styles.weightTitleRow}>
              <IconBox colors={t.weightGradient} size={32}>
                <Scale color="#FFFFFF" size={16} />
              </IconBox>
              <Text style={styles.weightTitle}>Weight</Text>
            </View>
            <View style={styles.weightDeltaPill}>
              <TrendingDown color={t.success} size={12} />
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
          <View>
            <ProgressBar
              progress={weightProgress}
              height={6}
              colors={[t.primary, t.accent]}
              trackColor={t.surface3}
              style={styles.weightProgress}
            />
            <View style={styles.weightScaleRow}>
              <Text style={styles.weightScaleText}>{minWeight + 18} kg</Text>
              <Text style={styles.weightPercentText}>
                {Math.round(weightProgress * 100)}%
              </Text>
              <Text style={styles.weightScaleText}>{targetWeight} kg</Text>
            </View>
          </View>
        </ThemedCard>

        {showStreak ? (
          <StreakCard
            streak={streak}
            badges={STREAK_BADGES}
            level={streakLevel}
            xp={streakXp}
            xpGoal={xpGoal}
            index={7}
          />
        ) : null}

        <Animated.View style={ctaEntrance}>
          <AnimatedPressable
            style={styles.widgetCta}
            onPress={() => navigation.navigate('AddWidget')}
            accessibilityRole="button"
            accessibilityLabel="Add Home Widget"
            accessibilityHint="Opens home widget options">
            <LinearGradient
              colors={isDark ? ['#16181F', '#26191C'] : ['#FFFFFF', '#FFF0F3']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.widgetGradient}>
              <View style={styles.widgetIcon}>
                <Plus color={t.primary} size={18} />
              </View>
              <View style={styles.widgetCopy}>
                <Text style={styles.widgetTitle}>Add Home Widget</Text>
                <Text style={styles.widgetSub}>Customize your health stats</Text>
              </View>
              <ChevronRight color={t.textTertiary} size={18} />
            </LinearGradient>
          </AnimatedPressable>
        </Animated.View>
      </ThemedScreen>

      <Modal
        visible={showTrackingPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTrackingPrompt(false)}>
        <View style={styles.modalBackdrop}>
          <Animated.View style={[styles.modalCard, { transform: [{ scale: sheetScale }] }]}>
            <LinearGradient colors={t.rings.steps.colors} style={styles.modalBadge}>
              <Footprints color="#FFFFFF" size={22} />
            </LinearGradient>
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
                style={[styles.modalButton, styles.modalPrimaryWrap]}
                onPress={handleEnableTracking}
                disabled={enablingTracking}>
                <LinearGradient
                  colors={t.primaryGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[StyleSheet.absoluteFill, styles.modalPrimaryFill]}
                />
                {enablingTracking ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryText}>Enable</Text>
                )}
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}


const useStyles = makeStyles(t => ({
  homeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  headerCopy: {
    flexShrink: 1,
  },
  headerDate: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  homeHeaderTitle: {
    ...typeScale.largeTitle,
    color: t.text,
    marginTop: 2,
  },
  caloriesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: t.caloriesPillBg,
    marginBottom: 4,
  },
  caloriesValue: {
    ...typeScale.footnote,
    fontWeight: '600',
    color: t.caloriesPillText,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroOverline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  goalChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: t.surface2,
  },
  goalChipText: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
  ringsWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  ringValue: {
    fontWeight: '800',
    color: t.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  ringCaption: {
    ...typeScale.caption,
    color: t.textTertiary,
    marginTop: -2,
  },
  weightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weightTitle: {
    ...typeScale.headline,
    color: t.text,
  },
  weightDeltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: withAlpha(t.success, 0.12),
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  weightDelta: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.success,
  },
  weightTarget: {
    ...typeScale.footnote,
    color: t.textSecondary,
    marginTop: 2,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  weightLeft: {
    flex: 1,
    minWidth: 0,
  },
  weightValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  weightValue: {
    ...typeScale.title1,
    color: t.text,
  },
  weightUnit: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  weightRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  weightRemainingValue: {
    ...typeScale.headline,
    color: t.text,
  },
  weightRightLabel: {
    ...typeScale.caption,
    color: t.textTertiary,
    marginTop: 1,
  },
  weightProgress: {
    marginBottom: 8,
  },
  weightScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weightScaleText: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  weightPercentText: {
    ...typeScale.caption,
    fontWeight: '700',
    color: t.primaryText,
  },
  widgetCta: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    ...t.cardShadow,
  },
  widgetGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    borderRadius: radii.lg,
  },
  widgetIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.primarySoft,
  },
  widgetCopy: {
    flex: 1,
  },
  widgetTitle: {
    ...typeScale.headline,
    color: t.text,
  },
  widgetSub: {
    ...typeScale.footnote,
    color: t.textSecondary,
    marginTop: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: t.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    backgroundColor: t.surfaceElevated,
    padding: 22,
    gap: 14,
    ...t.heroShadow,
  },
  modalBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...typeScale.title2,
    color: t.text,
  },
  modalBody: {
    ...typeScale.body,
    color: t.textSecondary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  modalButton: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 104,
  },
  modalSecondary: {
    backgroundColor: t.surface2,
  },
  modalPrimaryWrap: {
    overflow: 'hidden',
  },
  modalPrimaryFill: {
    borderRadius: 14,
  },
  modalSecondaryText: {
    ...typeScale.callout,
    fontWeight: '600',
    color: t.text,
  },
  modalPrimaryText: {
    ...typeScale.callout,
    fontWeight: '700',
    color: t.onAccent,
  },
}));
