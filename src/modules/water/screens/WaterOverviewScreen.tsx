import { NativeStackScreenProps } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import {
  Clock3,
  Droplets,
  Settings2,
  Plus,
  ChevronLeft,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { CircularProgress } from '../../../components/charts/CircularProgress';
import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { Screen } from '../../../components/common/Screen';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { WaterLineChart } from '../../../components/charts/WaterLineChart';
import { GradientButton } from '../../../components/common/GradientButton';
import { IconBox } from '../../../components/common/IconBox';
import { WaterStackParamList } from '../../../navigation/types';
import { useDashboardData } from '../../../services/healthSelectors';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { formatNumber } from '../../../utils/format';
import { toDayLabel } from '../../../utils/date';
import { toPercent } from '../../../utils/health';

type Props = NativeStackScreenProps<WaterStackParamList, 'WaterOverview'>;

const QUICK_ADD_PRESETS = [
  { amount: 150 },
  { amount: 200 },
  { amount: 250 },
  { amount: 300 },
];

export function WaterOverviewScreen({ navigation }: Props) {
  const [range, setRange] = useState<'Day' | 'Week' | 'Month'>('Week');
  const { water, waterGoal, todayWaterEntries, addWater } = useDashboardData();
  const waterHistory = useHealthStore(state => state.waterHistory);

  const remaining = Math.max(0, waterGoal - water);
  const percentage = toPercent(water, waterGoal);

  const historyEntries = useMemo(
    () =>
      Object.keys(waterHistory)
        .sort()
        .map(date => ({ date, water: waterHistory[date] ?? 0 })),
    [waterHistory],
  );

  const rangeWindow = range === 'Day' ? 1 : range === 'Week' ? 7 : 30;
  const rangedEntries = useMemo(
    () => historyEntries.slice(-rangeWindow),
    [historyEntries, rangeWindow],
  );

  const chartData = useMemo(
    () =>
      rangedEntries.map((entry, index) => ({
        label:
          range === 'Day'
            ? 'Today'
            : range === 'Week'
              ? toDayLabel(entry.date)
              : dayjs(entry.date).format('D'),
        value: entry.water,
        accent: index === rangedEntries.length - 1,
      })),
    [rangedEntries, range],
  );

  const averageWater = useMemo(
    () =>
      Math.round(
        rangedEntries.reduce((sum, e) => sum + e.water, 0) /
          Math.max(rangedEntries.length, 1),
      ),
    [rangedEntries],
  );

  const bestDay = useMemo(
    () => Math.max(...rangedEntries.map(e => e.water), 0),
    [rangedEntries],
  );

  const goalMetDays = useMemo(
    () => rangedEntries.filter(e => e.water >= waterGoal).length,
    [rangedEntries, waterGoal],
  );

  const handleQuickAdd = useCallback(
    (amount: number) => addWater(amount),
    [addWater],
  );

  const reversedEntries = useMemo(
    () => (todayWaterEntries.length ? [...todayWaterEntries].reverse() : []),
    [todayWaterEntries],
  );

  return (
    <Screen>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.textMuted} size={20} />
        </Pressable>

        <Text style={styles.title}>Water Tracker</Text>

        <Pressable
          style={styles.settingsButton}
          onPress={() => navigation.navigate('WaterSettings')}>
          <Settings2 color={theme.palette.textMuted} size={18} />
        </Pressable>
      </View>

      {/* ── Hero Card ── */}
      <AnimatedCard delay={0} style={styles.heroCard}>
        <View style={styles.heroTop}>
          <CircularProgress
            value={percentage}
            size={234}
            strokeWidth={13}
            gradientId="water-hero"
            colors={[theme.palette.blue, theme.palette.cyan]}
            showValue={false}
            centerIcon={<Droplets color={theme.palette.cyan} size={22} />}
            centerContent={
              <View style={styles.heroCenter}>
                <Droplets color={theme.palette.cyan} size={22} />
                <Text style={styles.heroValue}>{formatNumber(water)}</Text>
                <Text style={styles.heroGoalLabel}>/{formatNumber(waterGoal)} ml</Text>
              </View>
            }
          />
        </View>

        <Text style={styles.heroRemaining}>{formatNumber(remaining)} ml remaining</Text>

        <View style={styles.quickAddArea}>
          <View style={styles.quickRow}>
            {[150, 200, 250].map(amount => (
              <AnimatedPressable
                key={amount}
                onPress={() => handleQuickAdd(amount)}
                style={styles.quickTextButton}>
                <Text style={styles.quickText}>{`+${amount}`}</Text>
              </AnimatedPressable>
            ))}
          </View>
          <View style={styles.quickRowSingle}>
            {[300].map(amount => (
              <AnimatedPressable
                key={amount}
                onPress={() => handleQuickAdd(amount)}
                style={styles.quickTextButton}>
                <Text style={styles.quickText}>{`+${amount}`}</Text>
              </AnimatedPressable>
            ))}
          </View>
        </View>

        <GradientButton
          title="Add Custom Amount"
          onPress={() => navigation.navigate('AddWater')}
          leftSlot={<Plus size={18} color="#FFFFFF" />}
        />
      </AnimatedCard>

      {/* ── Segmented Range ── */}
      <SegmentedControl
        options={['Day', 'Week', 'Month']}
        value={range}
        onChange={setRange}
        uppercase={false}
      />

      <AnimatedCard delay={80} style={styles.chartCard}>
        <Text style={styles.sectionEyebrow}>WEEKLY OVERVIEW</Text>
        <WaterLineChart
          data={chartData.map(p => ({ label: p.label, value: p.value, accent: p.accent }))}
        />
      </AnimatedCard>

      {/* ── Today's Log ── */}
      <AnimatedCard delay={160}>
        <View style={styles.logHeader}>
          <Text style={styles.sectionEyebrow}>TODAY&apos;S LOG</Text>
        </View>
        <View style={styles.logList}>
          {reversedEntries.map((entry, index) => (
            <View key={entry.id} style={styles.logRow}>
              <View style={styles.logLeft}>
                <LinearGradient
                  colors={['rgba(48,128,255,0.18)', 'rgba(0,210,239,0.10)']}
                  style={styles.logIcon}>
                  <Droplets size={16} color={theme.palette.blue} />
                </LinearGradient>
                <View>
                  <View style={styles.logTimeRow}>
                    <Clock3 size={12} color={theme.palette.textMuted} />
                    <Text style={styles.logTime}>
                      {dayjs(entry.timestamp).format('h:mm A')}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={styles.logDelta}>{`+${entry.amount} ml`}</Text>
            </View>
          ))}
          {!todayWaterEntries.length && (
            <View style={styles.emptyState}>
              <Droplets size={32} color={theme.palette.textMuted} />
              <Text style={styles.emptyTitle}>No water logged yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap a quick-add button above to start tracking
              </Text>
            </View>
          )}
        </View>
      </AnimatedCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
  },
  title: {
    color: theme.palette.text,
    fontSize: 24,
    fontWeight: '800',
  },
  settingsButton: {
    width: 46,
    height: 46,
    borderRadius: 18,
    backgroundColor: theme.palette.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Hero
  heroCard: {
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
  },
  heroTop: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  heroValue: {
    color: theme.palette.text,
    fontSize: 40,
    fontWeight: '800',
  },
  heroGoalLabel: {
    color: theme.palette.textMuted,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  heroRemaining: {
    color: theme.palette.textMuted,
    textAlign: 'center',
    fontSize: 15,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },

  quickAddArea: {
    paddingHorizontal: 8,
    marginBottom: theme.spacing.sm,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  quickRowSingle: {
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTextButton: {
    paddingVertical: 8,
  },
  quickText: {
    color: theme.palette.text,
    fontSize: 16,
    fontWeight: '700',
  },

  // Chart
  chartCard: {
    paddingTop: theme.spacing.md,
  },

  // Section
  sectionEyebrow: {
    color: theme.palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },

  // Log
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  logList: {
    gap: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surfaceMuted,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  logLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  logTime: {
    color: theme.palette.textMuted,
    fontSize: 12,
  },
  logDelta: {
    color: theme.palette.text,
    fontSize: 16,
    fontWeight: '800',
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    gap: theme.spacing.xs,
  },
  emptyTitle: {
    color: theme.palette.textSoft,
    fontSize: 17,
    fontWeight: '700',
    marginTop: theme.spacing.xs,
  },
  emptySubtitle: {
    color: theme.palette.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
});
