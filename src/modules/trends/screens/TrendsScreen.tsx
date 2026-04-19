import dayjs from 'dayjs';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock3, ChevronRight, Droplets, Flame, Footprints, MapPin, Minus, TrendingUp } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Polyline } from 'react-native-svg';

import { MobileCard } from '../../../components/common/MobileCard';
import { Screen } from '../../../components/common/Screen';
import { AppRootStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { formatDistance, formatNumber, formatTrendDelta, type TrendDelta } from '../../../utils/format';
import {
  getActiveMinutesFromSteps,
  getCaloriesFromSteps,
  getDistanceFromSteps,
} from '../../../utils/health';

type ActivityCardProps = {
  label: string;
  value: string;
  unit: string;
  delta: TrendDelta;
  icon: React.ReactNode;
  sparkPoints: number[];
  sparkColor: string;
  gradient: [string, string];
  iconGradient: [string, string];
  onPress?: () => void;
};

function Sparkline({
  points,
  color,
}: {
  points: number[];
  color: string;
}) {
  const width = 56;
  const height = 26;
  const safePoints = points.length > 1 ? points : [0, 0];
  const max = Math.max(...safePoints, 1);
  const min = Math.min(...safePoints, 0);
  const range = Math.max(max - min, 1);
  const stepX = width / Math.max(safePoints.length - 1, 1);

  const polylinePoints = safePoints
    .map((point, index) => {
      const x = stepX * index;
      const y = height - ((point - min) / range) * (height - 2) - 1;
      return `${x},${y}`;
    })
    .join(' ');

  const pointCoords = safePoints.map((point, index) => ({
    x: stepX * index,
    y: height - ((point - min) / range) * (height - 2) - 1,
  }));

  const pathLength = pointCoords.reduce((total, current, index, source) => {
    if (index === 0) {
      return total;
    }
    const previous = source[index - 1]!;
    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    return total + Math.hypot(dx, dy);
  }, 1);

  const segmentLength = Math.max(12, Math.min(24, pathLength * 0.35));
  const travel = React.useRef(new Animated.Value(0)).current;
  const AnimatedPolyline = React.useMemo(
    () => Animated.createAnimatedComponent(Polyline),
    [],
  );

  React.useEffect(() => {
    travel.setValue(0);
    const loop = Animated.loop(
      Animated.timing(travel, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [travel]);

  const movingOffset = travel.interpolate({
    inputRange: [0, 1],
    outputRange: [pathLength, 0],
  });

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={polylinePoints}
        stroke={color}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.35}
      />
      <AnimatedPolyline
        points={polylinePoints}
        stroke={color}
        strokeWidth={2.4}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${segmentLength} ${pathLength}`}
        strokeDashoffset={movingOffset as unknown as number}
      />
    </Svg>
  );
}

function ActivityCard({
  label,
  value,
  unit,
  delta,
  icon,
  sparkPoints,
  sparkColor,
  gradient,
  iconGradient,
  onPress,
}: ActivityCardProps) {
  // When no baseline exists (e.g. first week of usage) we show a neutral
  // muted indicator instead of a misleading up / down arrow in green / red.
  const deltaColor = !delta.hasBaseline
    ? theme.palette.textMuted
    : delta.positive
      ? theme.palette.success
      : '#FF5A6C';
  const DeltaIcon = !delta.hasBaseline ? Minus : TrendingUp;

  return (
    <Pressable onPress={onPress}>
      <LinearGradient colors={gradient} style={styles.activityCard}>
        <View style={styles.activityLeft}>
          <LinearGradient colors={iconGradient} style={styles.activityIcon}>
            {icon}
          </LinearGradient>
          <View style={styles.activityCopy}>
            <Text style={styles.activityLabel}>{label}</Text>
            <View style={styles.valueRow}>
              <Text style={styles.activityValue}>{value}</Text>
              <Text style={styles.activityUnit}> {unit}</Text>
            </View>
            <View style={styles.deltaRow}>
              <DeltaIcon size={11} color={deltaColor} />
              <Text style={[styles.deltaText, { color: deltaColor }]}>
                {delta.label}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.activityRight}>
          <Sparkline points={sparkPoints} color={sparkColor} />
          <ChevronRight color="#7E8693" size={16} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

type ReportsMetric = NonNullable<AppRootStackParamList['Reports']>['initialMetric'];

export function TrendsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppRootStackParamList>>();
  const stepsHistory = useHealthStore(state => state.stepsHistory);
  const dateKeys = useMemo(() => {
    return Object.keys(stepsHistory).sort().slice(-14);
  }, [stepsHistory]);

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
  const distance = getDistanceFromSteps(totalSteps);
  const prevDistance = getDistanceFromSteps(prevTotalSteps);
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
  const bestDayLabel = dayjs().subtract(6 - bestDayIndex, 'day').format('dddd');
  const dailyAverage = Math.round(totalSteps / Math.max(thisWeek.length, 1));
  const openReports = (initialMetric: ReportsMetric) => {
    navigation.navigate('Reports', {
      initialMetric,
      initialRange: 'Week',
    });
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <Text style={styles.screenTitle}>Trends</Text>
        <View style={styles.rangePill}>
          <Text style={styles.rangePillText}>This Week</Text>
        </View>
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.kicker}>YOUR WEEKLY ACTIVITY</Text>
        <Text style={styles.heroTitle}>Great Progress!</Text>
      </View>

      <ActivityCard
        label="Steps"
        value={formatNumber(totalSteps)}
        unit="steps"
        delta={stepsDelta}
        icon={<Footprints color="#FFFFFF" size={15} />}
        sparkPoints={thisWeek}
        sparkColor="#FF4A63"
        gradient={['#2E1718', '#271B27']}
        iconGradient={['#FF4A63', '#F22408']}
        onPress={() => openReports('steps')}
      />

      <ActivityCard
        label="Calories"
        value={formatNumber(calories)}
        unit="kcal"
        delta={caloriesDelta}
        icon={<Flame color="#FFFFFF" size={15} />}
        sparkPoints={thisWeek.map(getCaloriesFromSteps)}
        sparkColor="#FF9A3D"
        gradient={['#2A180F', '#292013']}
        iconGradient={['#FFB020', '#F77D0A']}
        onPress={() => openReports('calories')}
      />

      <ActivityCard
        label="Distance"
        value={distance.toFixed(1)}
        unit="km"
        delta={distanceDelta}
        icon={<MapPin color="#FFFFFF" size={15} />}
        sparkPoints={thisWeek.map(getDistanceFromSteps)}
        sparkColor="#3D84FF"
        gradient={['#0E2236', '#0E1D2D']}
        iconGradient={['#33A1FF', '#2E6EFF']}
        onPress={() => openReports('distance')}
      />

      <ActivityCard
        label="Active Time"
        value={formatNumber(activeMinutes)}
        unit="min"
        delta={activeDelta}
        icon={<Clock3 color="#FFFFFF" size={15} />}
        sparkPoints={thisWeek.map(getActiveMinutesFromSteps)}
        sparkColor="#2CD77E"
        gradient={['#10271D', '#10241C']}
        iconGradient={['#1EDB88', '#10B981']}
        onPress={() => openReports('time')}
      />

      <MobileCard style={styles.highlightsCard}>
        <Text style={styles.highlightsTitle}>WEEKLY HIGHLIGHTS</Text>

        <Pressable onPress={() => openReports('steps')}>
          <LinearGradient
            colors={['rgba(17, 84, 44, 0.85)', 'rgba(8, 64, 36, 0.82)']}
            style={styles.highlightRow}>
            <View style={[styles.highlightIconWrap, { backgroundColor: 'rgba(26, 168, 102, 0.15)' }]}>
              <TrendingUp color="#2CD77E" size={15} />
            </View>
            <View style={styles.highlightCopy}>
              <Text style={styles.highlightHeadline}>Best day: {bestDayLabel}</Text>
              <Text style={styles.highlightSub}>{formatNumber(thisWeek[bestDayIndex] ?? 0)} steps</Text>
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => openReports('steps')}>
          <LinearGradient
            colors={['rgba(38, 14, 20, 0.95)', 'rgba(24, 17, 28, 0.92)']}
            style={styles.highlightRow}>
            <View style={[styles.highlightIconWrap, { backgroundColor: 'rgba(249, 65, 68, 0.15)' }]}>
              <Footprints color={theme.palette.primary} size={15} />
            </View>
            <View style={styles.highlightCopy}>
              <Text style={styles.highlightHeadline}>Daily average</Text>
              <Text style={styles.highlightSub}>{formatNumber(dailyAverage)} steps/day</Text>
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => openReports('distance')}>
          <LinearGradient
            colors={['rgba(14, 34, 54, 0.95)', 'rgba(14, 29, 45, 0.92)']}
            style={styles.highlightRow}>
            <View style={[styles.highlightIconWrap, { backgroundColor: 'rgba(48, 128, 255, 0.15)' }]}>
              <MapPin color={theme.palette.blue} size={15} />
            </View>
            <View style={styles.highlightCopy}>
              <Text style={styles.highlightHeadline}>Total distance</Text>
              <Text style={styles.highlightSub}>{formatDistance(distance)} this week</Text>
            </View>
          </LinearGradient>
        </Pressable>
      </MobileCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  screenTitle: {
    color: theme.palette.text,
    fontSize: 22,
    fontWeight: '700',
  },
  rangePill: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  rangePillText: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  titleBlock: {
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 0,
  },
  kicker: {
    color: '#8A8F99',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  heroTitle: {
    marginTop: 1,
    color: theme.palette.text,
    fontSize: 26,
    fontWeight: '800',
  },
  activityCard: {
    minHeight: 84,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  activityIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCopy: {
    minWidth: 0,
    flex: 1,
  },
  activityLabel: {
    color: '#A0A6B0',
    fontSize: 11,
    fontWeight: '600',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 0,
  },
  activityValue: {
    color: '#FFFFFF',
    fontSize: 27,
    lineHeight: 30,
    fontWeight: '800',
  },
  activityUnit: {
    color: '#9399A4',
    fontSize: 12,
    fontWeight: '500',
  },
  deltaRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deltaText: {
    fontSize: 10,
    fontWeight: '600',
  },
  activityRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  highlightsCard: {
    borderRadius: 16,
    padding: 8,
  },
  highlightsTitle: {
    color: '#8B909A',
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: '600',
    marginBottom: 8,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: '#0D131B',
    marginBottom: 5,
  },
  highlightIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCopy: {
    flex: 1,
    minWidth: 0,
  },
  highlightHeadline: {
    color: '#E9EDF3',
    fontSize: 13,
    fontWeight: '700',
  },
  highlightSub: {
    color: '#9CA4B1',
    fontSize: 11,
    marginTop: 1,
  },
});
