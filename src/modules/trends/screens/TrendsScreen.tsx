import dayjs from 'dayjs';
import { getLastNDaysKeys } from '../../../utils/date';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { BarChart3, Clock3, Flame, Footprints, MapPin, TrendingUp } from 'lucide-react-native';

import { EmptyState } from '../../../components/themed/EmptyState';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { TrendMetricCard } from '../../../components/trends/TrendMetricCard';
import { WeekBars } from '../../../components/trends/WeekBars';
import { AppRootStackParamList } from '../../../navigation/types';
import { useStepLength } from '../../../services/healthSelectors';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { formatDistance, formatNumber, formatTrendDelta } from '../../../utils/format';
import {
  getActiveMinutesFromSteps,
  getCaloriesFromSteps,
  getDistanceFromSteps,
} from '../../../utils/health';

type ReportsMetric = NonNullable<AppRootStackParamList['Reports']>['initialMetric'];

/** Count-up formatter that lands exactly on the original display string. */
const countFormat = (target: number, finalText: string, mid: (n: number) => string) => (n: number) =>
  n === target ? finalText : mid(n);

export function TrendsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppRootStackParamList>>();
  const { t } = useAppTheme();
  const styles = useStyles();
  const stepsHistory = useHealthStore(state => state.stepsHistory);
  const stepLengthM = useStepLength();
  // Last 14 calendar days (oldest first); days without data count as 0, so
  // "this week" is always today + the 6 days before it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dateKeys = useMemo(() => getLastNDaysKeys(14), [stepsHistory]);

  const thisWeek = useMemo(
    () => dateKeys.slice(-7).map(key => stepsHistory[key] ?? 0),
    [dateKeys, stepsHistory],
  );
  const lastWeek = useMemo(
    () => dateKeys.slice(-14, -7).map(key => stepsHistory[key] ?? 0),
    [dateKeys, stepsHistory],
  );

  const sum = (arr: number[]) => arr.reduce((acc, value) => acc + value, 0);
  const totalSteps = sum(thisWeek);
  const prevTotalSteps = sum(lastWeek);

  const calories = getCaloriesFromSteps(totalSteps);
  const prevCalories = getCaloriesFromSteps(prevTotalSteps);
  const distance = getDistanceFromSteps(totalSteps, stepLengthM);
  const prevDistance = getDistanceFromSteps(prevTotalSteps, stepLengthM);
  const activeMinutes = getActiveMinutesFromSteps(totalSteps);
  const prevActiveMinutes = getActiveMinutesFromSteps(prevTotalSteps);

  // User-friendly week-over-week deltas: caps at 999+, and renders
  // "New this week" when there's no previous-week baseline to divide by.
  const stepsDelta = formatTrendDelta(totalSteps, prevTotalSteps);
  const caloriesDelta = formatTrendDelta(calories, prevCalories);
  const distanceDelta = formatTrendDelta(distance, prevDistance);
  const activeDelta = formatTrendDelta(activeMinutes, prevActiveMinutes);

  const bestDayIndex =
    thisWeek.length === 0
      ? 0
      : thisWeek.reduce((bestIdx, value, idx, arr) => {
          return value > (arr[bestIdx] ?? 0) ? idx : bestIdx;
        }, 0);
  const bestDayLabel = dayjs(dateKeys.slice(-7)[bestDayIndex]).format('dddd');
  const dailyAverage = Math.round(totalSteps / Math.max(thisWeek.length, 1));
  const openReports = (initialMetric: ReportsMetric) => {
    navigation.navigate('Reports', {
      initialMetric,
      initialRange: 'Week',
    });
  };

  // Presentation-only derived data.
  const barLabels = useMemo(
    () => dateKeys.slice(-7).map(key => dayjs(key).format('dd').charAt(0)),
    [dateKeys],
  );
  const caloriesSpark = useMemo(() => thisWeek.map(getCaloriesFromSteps), [thisWeek]);
  const distanceSpark = useMemo(
    () => thisWeek.map(s => getDistanceFromSteps(s, stepLengthM)),
    [thisWeek, stepLengthM],
  );
  const activeSpark = useMemo(() => thisWeek.map(getActiveMinutesFromSteps), [thisWeek]);
  const distanceTenths = Math.round(distance * 10);
  const hasWeekData = thisWeek.some(v => v > 0);

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="Trends"
          overline="Your weekly activity"
          trailing={
            <View style={styles.rangePill}>
              <Text style={styles.rangePillText} numberOfLines={1}>
                This Week
              </Text>
            </View>
          }
        />

        <ThemedCard variant="hero" index={1}>
          <View style={styles.heroTop}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroOverline}>Weekly steps</Text>
              <Text style={styles.heroTitle}>Great Progress!</Text>
            </View>
            <View style={styles.avgChip}>
              <Text style={styles.avgChipValue}>{formatNumber(dailyAverage)}</Text>
              <Text style={styles.avgChipLabel}>avg / day</Text>
            </View>
          </View>
          {hasWeekData ? (
            <WeekBars
              values={thisWeek}
              labels={barLabels}
              highlightIndex={bestDayIndex}
              average={dailyAverage}
              delay={180}
              accessibilityLabel={`Steps this week. Best day ${bestDayLabel}, ${formatNumber(
                thisWeek[bestDayIndex] ?? 0,
              )} steps. Daily average ${formatNumber(dailyAverage)} steps.`}
            />
          ) : (
            <EmptyState
              Icon={BarChart3}
              title="No activity yet"
              subtitle="Your week will build up here as you walk."
            />
          )}
        </ThemedCard>

        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <TrendMetricCard
              label="Steps"
              countValue={totalSteps}
              format={countFormat(totalSteps, formatNumber(totalSteps), formatNumber)}
              unit="steps"
              delta={stepsDelta}
              Icon={Footprints}
              colors={t.rings.steps.colors}
              tint="steps"
              sparkPoints={thisWeek}
              sparkId="steps"
              index={2}
              containerStyle={styles.gridItem}
              onPress={() => openReports('steps')}
            />
            <TrendMetricCard
              label="Calories"
              countValue={calories}
              format={countFormat(calories, formatNumber(calories), formatNumber)}
              unit="kcal"
              delta={caloriesDelta}
              Icon={Flame}
              colors={t.scoreGradient}
              tint="calories"
              sparkPoints={caloriesSpark}
              sparkId="calories"
              index={3}
              containerStyle={styles.gridItem}
              onPress={() => openReports('calories')}
            />
          </View>
          <View style={styles.gridRow}>
            <TrendMetricCard
              label="Distance"
              countValue={distanceTenths}
              format={countFormat(distanceTenths, distance.toFixed(1), n => (n / 10).toFixed(1))}
              unit="km"
              delta={distanceDelta}
              Icon={MapPin}
              colors={t.rings.water.colors}
              tint="water"
              sparkPoints={distanceSpark}
              sparkId="distance"
              index={4}
              containerStyle={styles.gridItem}
              onPress={() => openReports('distance')}
            />
            <TrendMetricCard
              label="Active Time"
              countValue={activeMinutes}
              format={countFormat(activeMinutes, formatNumber(activeMinutes), formatNumber)}
              unit="min"
              delta={activeDelta}
              Icon={Clock3}
              colors={t.rings.active.colors}
              tint="active"
              sparkPoints={activeSpark}
              sparkId="active"
              index={5}
              containerStyle={styles.gridItem}
              onPress={() => openReports('time')}
            />
          </View>
        </View>

        <ThemedSection title="Weekly highlights" index={6}>
          <ThemedListRow
            label={`Best day: ${bestDayLabel}`}
            sublabel={`${formatNumber(thisWeek[bestDayIndex] ?? 0)} steps`}
            Icon={TrendingUp}
            iconColor={t.success}
            onPress={() => openReports('steps')}
          />
          <ThemedListRow
            label="Daily average"
            sublabel={`${formatNumber(dailyAverage)} steps/day`}
            Icon={Footprints}
            iconColor={t.primary}
            onPress={() => openReports('steps')}
          />
          <ThemedListRow
            label="Total distance"
            sublabel={`${formatDistance(distance)} this week`}
            Icon={MapPin}
            iconColor={t.rings.water.colors[0]}
            onPress={() => openReports('distance')}
          />
        </ThemedSection>
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  rangePill: {
    paddingHorizontal: 12,
    height: 30,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: t.surface2,
    borderWidth: 1,
    borderColor: t.border,
  },
  rangePillText: {
    ...typeScale.caption,
    fontWeight: '600',
    color: t.textSecondary,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroCopy: {
    flexShrink: 1,
  },
  heroOverline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  heroTitle: {
    ...typeScale.title1,
    fontWeight: '800',
    color: t.text,
    marginTop: 2,
  },
  avgChip: {
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: t.primarySoft,
  },
  avgChipValue: {
    ...typeScale.headline,
    fontWeight: '800',
    color: t.primaryText,
  },
  avgChipLabel: {
    ...typeScale.caption,
    fontSize: 11,
    color: t.textSecondary,
  },
  grid: {
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gridItem: {
    flex: 1,
    minWidth: 0,
  },
}));
