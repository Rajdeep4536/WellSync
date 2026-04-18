import dayjs from 'dayjs';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Droplets, Flame, Footprints, TimerReset } from 'lucide-react-native';

import { WeeklySummaryCard } from '../../../components/cards/WeeklySummaryCard';
import { AnalyticsBarChart } from '../../../components/charts/AnalyticsBarChart';
import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { AppHeader } from '../../../components/common/AppHeader';
import { Screen } from '../../../components/common/Screen';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import {
  buildAnalyticsSeries,
  buildRangeEntries,
} from '../../../services/healthSelectors';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import {
  buildLast7DaysData,
  calculateAverageSteps,
  calculateTotalWater,
} from '../../../utils/calculations';
import { formatNumber } from '../../../utils/format';
import {
  getActiveMinutesFromSteps,
  getCaloriesFromSteps,
  getDistanceFromSteps,
} from '../../../utils/health';

type RangeOption = 'day' | 'week' | 'month' | 'year';
type MetricOption = 'steps' | 'calories' | 'distance' | 'time';

const rangeOptions: RangeOption[] = ['day', 'week', 'month', 'year'];
const metricOptions: MetricOption[] = ['steps', 'calories', 'distance', 'time'];

export function AnalyticsScreen() {
  const stepGoal = useHealthStore(state => state.stepGoal);
  const waterGoal = useHealthStore(state => state.waterGoal);
  const stepsHistory = useHealthStore(state => state.stepsHistory);
  const waterHistory = useHealthStore(state => state.waterHistory);
  const entries = buildLast7DaysData(stepsHistory, waterHistory);
  const [range, setRange] = useState<RangeOption>('week');
  const [metric, setMetric] = useState<MetricOption>('steps');
  const [selectedIndex, setSelectedIndex] = useState(
    Math.max(0, entries.length - 1),
  );

  const rangeEntries = useMemo(
    () => buildRangeEntries(entries, range),
    [entries, range],
  );
  const chartData = useMemo(
    () => buildAnalyticsSeries(rangeEntries, metric),
    [metric, rangeEntries],
  );

  const labels = rangeEntries.map(entry =>
    range === 'week' || range === 'day'
      ? dayjs(entry.date).format('dd').charAt(0)
      : entry.date,
  );

  const totalSteps = entries.reduce((sum, entry) => sum + entry.steps, 0);
  const totalCalories = entries.reduce(
    (sum, entry) => sum + getCaloriesFromSteps(entry.steps),
    0,
  );
  const totalDistance = entries.reduce(
    (sum, entry) => sum + getDistanceFromSteps(entry.steps),
    0,
  );
  const totalTime = entries.reduce(
    (sum, entry) => sum + getActiveMinutesFromSteps(entry.steps),
    0,
  );
  const averageSteps = calculateAverageSteps(entries);
  const totalWater = calculateTotalWater(entries);

  // Compute real delta strings from actual data
  const weeklyWaterPercent = Math.round(
    (totalWater / (waterGoal * 7)) * 100,
  );
  const avgTime = Math.round(totalTime / Math.max(1, entries.length));

  const goalMap = {
    steps: stepGoal,
    calories: getCaloriesFromSteps(stepGoal),
    distance: getDistanceFromSteps(stepGoal),
    time: getActiveMinutesFromSteps(stepGoal),
  };

  const unitMap = {
    steps: 'steps',
    calories: 'kcal',
    distance: 'km',
    time: 'min',
  };

  return (
    <Screen>
      <AppHeader
        title="Trends & Reports"
        subtitle="Weekly momentum and deep analytics"
      />
      <View style={styles.summaryGrid}>
        <WeeklySummaryCard
          title="Weekly Steps"
          value={formatNumber(totalSteps)}
          delta={`Avg ${formatNumber(averageSteps)} / day`}
          icon={Footprints}
          colors={['#FF7A18', '#FF4D4D']}
        />
        <WeeklySummaryCard
          title="Calories Burned"
          value={formatNumber(totalCalories)}
          delta={`Avg ${formatNumber(Math.round(totalCalories / 7))} / day`}
          icon={Flame}
          colors={['#F97316', '#EF4444']}
        />
        <WeeklySummaryCard
          title="Hydration"
          value={`${formatNumber(totalWater)} ml`}
          delta={`${weeklyWaterPercent}% of weekly goal`}
          icon={Droplets}
          colors={['#3B82F6', '#22D3EE']}
        />
        <WeeklySummaryCard
          title="Active Minutes"
          value={formatNumber(totalTime)}
          delta={`Avg ${avgTime} min / day`}
          icon={TimerReset}
          colors={['#22C55E', '#10B981']}
        />
      </View>
      <AnimatedCard>
        <SegmentedControl
          options={rangeOptions}
          value={range}
          onChange={setRange}
        />
        <View style={styles.spacer} />
        <SegmentedControl
          options={metricOptions}
          value={metric}
          onChange={setMetric}
        />
        <View style={styles.spacer} />
        <AnalyticsBarChart
          data={chartData}
          labels={labels}
          selectedIndex={selectedIndex}
          onSelect={setSelectedIndex}
          goal={goalMap[metric]}
          unit={unitMap[metric]}
        />
      </AnimatedCard>
      <AnimatedCard>
        <View style={styles.highlightRow}>
          <View style={styles.highlightItem}>
            <View style={styles.highlightValueRow}>
              <Footprints color={theme.palette.primary} size={16} />
              <View>
                <Text style={styles.highlightValue}>
                  {formatNumber(totalDistance)} km
                </Text>
                <Text style={styles.highlightLabel}>Distance covered</Text>
              </View>
            </View>
          </View>
          <View style={styles.highlightItem}>
            <View style={styles.highlightValueRow}>
              <Flame color={theme.palette.accent} size={16} />
              <View>
                <Text style={styles.highlightValue}>
                  {formatNumber(averageSteps)}
                </Text>
                <Text style={styles.highlightLabel}>Average daily steps</Text>
              </View>
            </View>
          </View>
        </View>
      </AnimatedCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  spacer: {
    height: theme.spacing.md,
  },
  highlightRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  highlightItem: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surfaceMuted,
  },
  highlightValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  highlightValue: {
    color: theme.palette.text,
    fontSize: theme.typography.title,
    fontWeight: '800',
  },
  highlightLabel: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
    marginTop: 2,
  },
});
