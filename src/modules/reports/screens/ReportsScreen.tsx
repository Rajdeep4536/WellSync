import { NativeStackScreenProps } from '@react-navigation/native-stack';
import dayjs from 'dayjs';
import {
  CalendarDays,
  Flame,
  Footprints,
  Route,
  Sigma,
  Target,
  Timer,
  Trophy,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { SimpleBarChart } from '../../../components/charts/SimpleBarChart';
import { AnimatedNumber } from '../../../components/themed/AnimatedNumber';
import { IconChip } from '../../../components/themed/IconChip';
import { StatTile } from '../../../components/themed/StatTile';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedChip } from '../../../components/themed/ThemedChip';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSegmented } from '../../../components/themed/ThemedSegmented';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { AppRootStackParamList } from '../../../navigation/types';
import { useStepLength } from '../../../services/healthSelectors';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { ThemeTokens, TintKey, radii, typeScale } from '../../../theme/tokens';
import { getDistanceFromSteps } from '../../../utils/health';

type Props = NativeStackScreenProps<AppRootStackParamList, 'Reports'>;
type Metric = 'steps' | 'calories' | 'distance' | 'time';
type Range = 'Day' | 'Week' | 'Month' | 'Year';

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: 'Day', label: 'Day' },
  { value: 'Week', label: 'Week' },
  { value: 'Month', label: 'Month' },
  { value: 'Year', label: 'Year' },
];

const METRIC_OPTIONS: { key: Metric; label: string; Icon: LucideIcon }[] = [
  { key: 'steps', label: 'Steps', Icon: Footprints },
  { key: 'calories', label: 'Calories', Icon: Flame },
  { key: 'distance', label: 'Distance', Icon: Route },
  { key: 'time', label: 'Active', Icon: Timer },
];

// Presentation only: unit + accent + tint per metric.
const METRIC_UNIT: Record<Metric, string> = {
  steps: 'steps',
  calories: 'kcal',
  distance: 'km',
  time: 'min',
};

const METRIC_TINT: Record<Metric, TintKey> = {
  steps: 'steps',
  calories: 'calories',
  distance: 'water',
  time: 'active',
};

const RANGE_CAPTION: Record<Range, string> = {
  Day: 'Today',
  Week: 'Last 7 days',
  Month: 'Last 30 days',
  Year: 'Last 12 months',
};

function metricColor(t: ThemeTokens, metric: Metric): string {
  switch (metric) {
    case 'calories':
      return t.accent;
    case 'distance':
      return t.rings.water.colors[0];
    case 'time':
      return t.rings.active.colors[0];
    default:
      return t.rings.steps.colors[0];
  }
}

const formatInt = (n: number) => Math.round(n).toLocaleString();

export function ReportsScreen({ navigation, route }: Props) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const [metric, setMetric] = useState<Metric>(route.params?.initialMetric ?? 'steps');
  const [range, setRange] = useState<Range>(route.params?.initialRange ?? 'Week');
  const stepsHistory = useHealthStore(state => state.stepsHistory);
  const waterHistory = useHealthStore(state => state.waterHistory);
  const stepLengthM = useStepLength();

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
            ? getDistanceFromSteps(entry.steps, stepLengthM)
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
  }, [metric, range, rangedEntries, stepLengthM]);

  const total = series.reduce((sum, item) => sum + Number(item.value), 0);
  const average = total / Math.max(series.length, 1);
  const bestDay = Math.max(...series.map(item => Number(item.value)), 0);
  const goalDays = series.filter(
    item =>
      Number(item.value) >=
      (metric === 'steps' ? 8000 : metric === 'calories' ? 500 : metric === 'distance' ? 5 : 60),
  ).length;
  const totalDays = Math.max(series.length, 1);

  const accent = metricColor(t, metric);
  const metricLabel = METRIC_OPTIONS.find(item => item.key === metric)?.label ?? 'Steps';
  const MetricIcon = METRIC_OPTIONS.find(item => item.key === metric)?.Icon ?? Footprints;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          index={0}
          title="Reports"
          subtitle={`${metricLabel} · ${RANGE_CAPTION[range]}`}
          onBack={() => navigation.goBack()}
        />

        <View style={styles.controls}>
          <ThemedSegmented options={RANGE_OPTIONS} value={range} onChange={setRange} />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}>
            {METRIC_OPTIONS.map(item => {
              const selected = metric === item.key;
              return (
                <ThemedChip
                  key={item.key}
                  label={item.label}
                  Icon={item.Icon}
                  selected={selected}
                  color={metricColor(t, item.key)}
                  onPress={() => setMetric(item.key as Metric)}
                />
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.summaryRow}>
          <StatTile
            index={1}
            label="Average"
            value={Math.round(average)}
            format={formatInt}
            caption="per day"
            Icon={CalendarDays}
            color={accent}
          />
          <StatTile
            index={2}
            delay={60}
            label="Total"
            value={Math.round(total)}
            format={formatInt}
            caption="all days"
            Icon={Sigma}
            color={accent}
          />
          <StatTile
            index={3}
            label="Goal"
            value={`${goalDays}/${totalDays}`}
            caption="days met"
            Icon={Target}
            color={t.success}
          />
        </View>

        <ThemedCard index={4}>
          <View style={styles.chartHeader}>
            <IconChip Icon={MetricIcon} color={accent} size={34} />
            <View style={styles.chartTitleWrap}>
              <Text style={styles.overline}>{RANGE_CAPTION[range]}</Text>
              <Text style={styles.chartTitle} numberOfLines={1}>
                {metricLabel}
              </Text>
            </View>
            <View style={styles.unitPill}>
              <Text style={styles.unitPillText}>{METRIC_UNIT[metric]}</Text>
            </View>
          </View>

          <SimpleBarChart data={series} color={accent} />

          <View style={[styles.bestDayBox, { backgroundColor: t.tint[METRIC_TINT[metric]] }]}>
            <View style={styles.bestDayLeft}>
              <IconChip Icon={Trophy} color={t.warning} size={36} />
              <View>
                <Text style={styles.bestDayLabel}>Best Day</Text>
                <AnimatedNumber
                  value={Math.round(bestDay)}
                  format={formatInt}
                  style={styles.bestDayValue}
                  numberOfLines={1}
                />
              </View>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: accent }]} />
              {/* The accent bar is the most recent entry; no goal line is drawn. */}
              <Text style={styles.legendText}>Latest</Text>
            </View>
          </View>
        </ThemedCard>
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  controls: {
    gap: 12,
  },
  // Bleeds to the screen edges so the chip row scrolls under the gutter.
  filterScroll: {
    marginHorizontal: -16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chartTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  overline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  chartTitle: {
    ...typeScale.headline,
    color: t.text,
    marginTop: 2,
  },
  unitPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: t.surface2,
  },
  unitPillText: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
  bestDayBox: {
    borderRadius: radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bestDayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bestDayLabel: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
  bestDayValue: {
    ...typeScale.title2,
    fontWeight: '800',
    color: t.text,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
}));
