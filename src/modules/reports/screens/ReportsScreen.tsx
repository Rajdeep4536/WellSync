import { NativeStackScreenProps } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import { ChevronLeft } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { Screen } from '../../../components/common/Screen';
import { SegmentedControl } from '../../../components/common/SegmentedControl';
import { SimpleBarChart } from '../../../components/charts/SimpleBarChart';
import { AppRootStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';

type Props = NativeStackScreenProps<AppRootStackParamList, 'Reports'>;
type Metric = 'steps' | 'calories' | 'distance' | 'time';
type Range = 'Day' | 'Week' | 'Month' | 'Year';

export function ReportsScreen({ navigation, route }: Props) {
  const [metric, setMetric] = useState<Metric>(route.params?.initialMetric ?? 'steps');
  const [range, setRange] = useState<Range>(route.params?.initialRange ?? 'Week');
  const stepsHistory = useHealthStore(state => state.stepsHistory);
  const waterHistory = useHealthStore(state => state.waterHistory);

  const historyEntries = useMemo(
    () =>
      Object.keys({ ...stepsHistory, ...waterHistory })
        .sort()
        .map(date => ({
          date,
          steps: stepsHistory[date] ?? 0,
          water: waterHistory[date] ?? 0,
        })),
    [stepsHistory, waterHistory],
  );

  const rangeWindow = range === 'Day' ? 1 : range === 'Week' ? 7 : range === 'Month' ? 30 : 365;
  const rangedEntries = useMemo(
    () => historyEntries.slice(-rangeWindow),
    [historyEntries, rangeWindow],
  );

  const series = useMemo(() => {
    return rangedEntries.map((entry, index) => {
      const value =
        metric === 'calories'
          ? Math.round(entry.steps * 0.04)
          : metric === 'distance'
            ? Number((entry.steps * 0.0008).toFixed(1))
            : metric === 'time'
              ? Math.round(entry.steps / 120)
              : entry.steps;

      return {
        label:
          range === 'Day'
            ? 'Today'
            : range === 'Week'
              ? dayjs(entry.date).format('dd').charAt(0)
              : range === 'Month'
                ? dayjs(entry.date).format('D')
                : dayjs(entry.date).format('MMM'),
        value,
        accent: index === rangedEntries.length - 1,
      };
    });
  }, [metric, range, rangedEntries]);

  const total = series.reduce((sum, item) => sum + Number(item.value), 0);
  const average = total / Math.max(series.length, 1);
  const bestDay = Math.max(...series.map(item => Number(item.value)), 0);
  const goalDays = series.filter(
    item =>
      Number(item.value) >=
      (metric === 'steps' ? 8000 : metric === 'calories' ? 500 : metric === 'distance' ? 5 : 60),
  ).length;
  const totalDays = Math.max(series.length, 1);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.text} size={20} />
        </Pressable>
        <Text style={styles.heading}>Reports</Text>
      </View>

      <SegmentedControl options={['Day', 'Week', 'Month', 'Year']} value={range} onChange={setRange} />

      <View style={styles.filterRow}>
        {[
          { key: 'steps', label: 'Steps' },
          { key: 'calories', label: 'Calories' },
          { key: 'distance', label: 'Distance' },
          { key: 'time', label: 'Active' },
        ].map(item => {
          const selected = metric === item.key;
          return (
            <Pressable
              key={item.key}
              style={[styles.filterChip, selected && styles.filterChipActive]}
              onPress={() => setMetric(item.key as Metric)}>
              <Text style={[styles.filterText, selected && styles.filterTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.summaryRow}>
        <AnimatedCard delay={0} style={styles.summaryCard}>
          <Text style={styles.summaryTop}>Average</Text>
          <Text style={styles.summaryValue}>{Math.round(average).toLocaleString()}</Text>
          <Text style={styles.summaryBottom}>per day</Text>
        </AnimatedCard>
        <AnimatedCard delay={40} style={styles.summaryCard}>
          <Text style={styles.summaryTop}>Total</Text>
          <Text style={styles.summaryValue}>{Math.round(total).toLocaleString()}</Text>
          <Text style={styles.summaryBottom}>all days</Text>
        </AnimatedCard>
        <AnimatedCard delay={80} style={styles.summaryCard}>
          <Text style={styles.summaryTop}>Goal Met</Text>
          <Text style={styles.summaryValue}>{goalDays}/{totalDays}</Text>
          <Text style={styles.summaryBottom}>days</Text>
        </AnimatedCard>
      </View>

      <AnimatedCard delay={120}>
        <SimpleBarChart data={series} color={theme.palette.primary} />
        <View style={styles.tooltipCard}>
          <View>
            <Text style={styles.tooltipLabel}>Best Day</Text>
            <Text style={styles.tooltipValue}>{Math.round(bestDay).toLocaleString()}</Text>
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendDot} />
            <Text style={styles.legendText}>Goal</Text>
          </View>
        </View>
      </AnimatedCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  filterChip: {
    borderRadius: 999,
    backgroundColor: theme.palette.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  filterChipActive: {
    backgroundColor: theme.palette.primary,
  },
  filterText: {
    color: theme.palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  summaryTop: {
    color: theme.palette.textMuted,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  summaryValue: {
    color: theme.palette.text,
    fontSize: 22,
    fontWeight: '700',
    marginTop: 10,
  },
  summaryBottom: {
    color: theme.palette.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  tooltipCard: {
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(19,22,26,0.82)',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tooltipLabel: {
    color: theme.palette.textMuted,
    fontSize: 10,
  },
  tooltipValue: {
    color: theme.palette.text,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 2,
    backgroundColor: theme.palette.primary,
  },
  legendText: {
    color: theme.palette.textMuted,
    fontSize: 10,
  },
});
