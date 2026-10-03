import { NativeStackScreenProps } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import { Clock3, Droplets, Plus, Settings2 } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { sizeFor, withAlpha } from '../../../components/activity/ringMath';
import { useReduceMotion } from '../../../components/auth/useReduceMotion';
import { CircularProgress } from '../../../components/charts/CircularProgress';
import { WaterLineChart } from '../../../components/charts/WaterLineChart';
import { GradientButton } from '../../../components/common/GradientButton';
import { AnimatedNumber } from '../../../components/themed/AnimatedNumber';
import { EmptyState } from '../../../components/themed/EmptyState';
import { IconChip } from '../../../components/themed/IconChip';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedIconButton } from '../../../components/themed/ThemedIconButton';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSegmented, type SegmentOption } from '../../../components/themed/ThemedSegmented';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { useEntrance } from '../../../components/themed/useEntrance';
import { WaterOrb } from '../../../components/water/WaterOrb';
import { WaterQuickAddChip } from '../../../components/water/WaterQuickAddChip';
import { WaterStackParamList } from '../../../navigation/types';
import { useDashboardData } from '../../../services/healthSelectors';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { formatNumber } from '../../../utils/format';
import { toDayLabel } from '../../../utils/date';
import { toPercent } from '../../../utils/health';

type Props = NativeStackScreenProps<WaterStackParamList, 'WaterOverview'>;

type Range = 'Day' | 'Week' | 'Month';

const OVERVIEW_TITLE: Record<Range, string> = {
  Day: 'Daily overview',
  Week: 'Weekly overview',
  Month: 'Monthly overview',
};

const QUICK_ADD_AMOUNTS = [150, 200, 250, 300];

const RANGE_OPTIONS: SegmentOption<Range>[] = [
  { value: 'Day', label: 'Day' },
  { value: 'Week', label: 'Week' },
  { value: 'Month', label: 'Month' },
];

export function WaterOverviewScreen({ navigation }: Props) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const segmentedEntrance = useEntrance(2, reduceMotion);
  const { width } = useWindowDimensions();

  const [range, setRange] = useState<Range>('Week');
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

  // Ring sized like Home's hero; the water orb sits inside the ring.
  const waterColors = t.rings.water.colors;
  const waterColor = waterColors[0];
  const ringSize = sizeFor(width);
  const ringStroke = Math.round(ringSize * 0.056);
  const orbSize = ringSize - ringStroke * 2 - 18;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="Water Tracker"
          onBack={() => navigation.goBack()}
          trailing={
            <ThemedIconButton
              Icon={Settings2}
              iconSize={18}
              accessibilityLabel="Water tracker settings"
              onPress={() => navigation.navigate('WaterSettings')}
            />
          }
          index={0}
        />

        {/* ── Hero ── */}
        <ThemedCard variant="hero" index={1}>
          <View style={styles.heroTop}>
            <Text style={styles.overline}>Today</Text>
            <View style={styles.goalChip}>
              <Text style={styles.goalChipText}>Goal {formatNumber(waterGoal)} ml</Text>
            </View>
          </View>

          <View
            style={styles.ringWrap}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Water ${formatNumber(water)} of ${formatNumber(waterGoal)} millilitres, ${percentage} percent`}>
            <CircularProgress
              value={percentage}
              size={ringSize}
              strokeWidth={ringStroke}
              gradientId="water-hero"
              colors={waterColors}
              trackColor={t.rings.water.trackColor}
              showValue={false}
              centerContent={
                <WaterOrb progress={percentage / 100} size={orbSize} colors={waterColors}>
                  <Droplets color={waterColor} size={20} />
                  <AnimatedNumber
                    value={water}
                    format={formatNumber}
                    style={[styles.heroValue, { fontSize: Math.round(orbSize * 0.2) }]}
                    numberOfLines={1}
                  />
                  <Text style={styles.heroGoalLabel}>/{formatNumber(waterGoal)} ml</Text>
                </WaterOrb>
              }
            />
          </View>

          <View style={styles.heroMeta}>
            <View style={[styles.percentPill, { backgroundColor: withAlpha(waterColor, 0.14) }]}>
              <Text style={[styles.percentText, { color: waterColor }]}>{percentage}%</Text>
            </View>
            <Text style={styles.heroRemaining}>{formatNumber(remaining)} ml remaining</Text>
          </View>

          <View style={styles.quickRow}>
            {QUICK_ADD_AMOUNTS.map(amount => (
              <WaterQuickAddChip
                key={amount}
                amount={amount}
                onPress={() => handleQuickAdd(amount)}
              />
            ))}
          </View>

          <GradientButton
            title="Add Custom Amount"
            onPress={() => navigation.navigate('AddWater')}
            leftSlot={<Plus size={18} color={t.onAccent} />}
          />
        </ThemedCard>

        {/* ── Segmented Range ── */}
        <Animated.View style={segmentedEntrance}>
          <ThemedSegmented options={RANGE_OPTIONS} value={range} onChange={setRange} />
        </Animated.View>

        {/* ── Chart ── */}
        <ThemedCard index={3}>
          <View style={styles.cardHeader}>
            <Text style={styles.overline}>{OVERVIEW_TITLE[range]}</Text>
            <IconChip Icon={Droplets} color={waterColor} size={28} />
          </View>
          <WaterLineChart
            data={chartData.map(p => ({ label: p.label, value: p.value, accent: p.accent }))}
            colors={waterColors}
          />
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Average</Text>
              <View style={styles.statValueRow}>
                <AnimatedNumber value={averageWater} format={formatNumber} style={styles.statValue} />
                <Text style={styles.statUnit}>ml</Text>
              </View>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Best day</Text>
              <View style={styles.statValueRow}>
                <AnimatedNumber value={bestDay} format={formatNumber} style={styles.statValue} />
                <Text style={styles.statUnit}>ml</Text>
              </View>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Goal met</Text>
              <View style={styles.statValueRow}>
                <Text style={styles.statValue}>
                  {goalMetDays}/{rangedEntries.length}
                </Text>
                <Text style={styles.statUnit}>days</Text>
              </View>
            </View>
          </View>
        </ThemedCard>

        {/* ── Today's Log ── */}
        <ThemedCard index={4}>
          <View style={styles.cardHeader}>
            <Text style={styles.overline}>TODAY&apos;S LOG</Text>
            {todayWaterEntries.length ? (
              <View style={styles.countPill}>
                <Text style={styles.countText}>
                  {todayWaterEntries.length} {todayWaterEntries.length === 1 ? 'entry' : 'entries'}
                </Text>
              </View>
            ) : null}
          </View>
          <View>
            {reversedEntries.map((entry, index) => (
              <View key={entry.id}>
                {index > 0 ? <View style={styles.logSeparator} /> : null}
                <View style={styles.logRow}>
                  <IconChip Icon={Droplets} color={waterColor} size={36} />
                  <View style={styles.logCopy}>
                    <View style={styles.logTimeRow}>
                      <Clock3 size={13} color={t.textTertiary} />
                      <Text style={styles.logTime}>
                        {dayjs(entry.timestamp).format('h:mm A')}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.logDelta, { color: waterColor }]}>
                    {`+${entry.amount} ml`}
                  </Text>
                </View>
              </View>
            ))}
            {!todayWaterEntries.length && (
              <EmptyState
                Icon={Droplets}
                color={waterColor}
                title="No water logged yet"
                subtitle="Tap a quick-add button above to start tracking"
              />
            )}
          </View>
        </ThemedCard>
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overline: {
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
  ringWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  heroValue: {
    fontWeight: '800',
    color: t.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
    marginTop: 2,
  },
  heroGoalLabel: {
    ...typeScale.footnote,
    fontWeight: '600',
    color: t.textSecondary,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: -4,
  },
  percentPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  percentText: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  heroRemaining: {
    ...typeScale.callout,
    color: t.textSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radii.md,
    backgroundColor: t.surface2,
    paddingVertical: 12,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    minWidth: 0,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: t.separator,
  },
  statLabel: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  statValue: {
    ...typeScale.headline,
    fontWeight: '700',
    color: t.text,
  },
  statUnit: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: t.surface2,
  },
  countText: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  logSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.separator,
    marginLeft: 48,
  },
  logCopy: {
    flex: 1,
    minWidth: 0,
  },
  logTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logTime: {
    ...typeScale.body,
    fontWeight: '600',
    color: t.text,
  },
  logDelta: {
    ...typeScale.headline,
    fontWeight: '800',
  },
}));
