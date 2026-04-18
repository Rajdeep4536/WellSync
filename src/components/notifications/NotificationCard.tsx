import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ChevronDown, Footprints, Flame, RotateCw } from 'lucide-react-native';

import { theme } from '../../theme';
import { formatNumber } from '../../utils/format';
import { ProgressBar } from './NotificationProgressBar';
import { StatItem } from './NotificationStatItem';

export type NotificationCardProps = {
  steps: number;
  calories: number;
  /** 0..1 fill ratio */
  progress: number;
  /** e.g. "Now" */
  timestamp: string;
  expanded?: boolean;
};

function AppIcon({ Icon }: { Icon: (props: { size?: number; color?: string }) => React.ReactNode }) {
  return (
    <LinearGradient
      colors={['#FF4D4D', '#F94144']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.appIcon}>
      <Icon size={15} color="#FFFFFF" />
    </LinearGradient>
  );
}

export function NotificationCard({
  steps,
  calories,
  progress,
  timestamp,
  expanded = false,
}: NotificationCardProps) {
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <AppIcon Icon={Footprints} />
          <Text style={styles.headerText} numberOfLines={1} ellipsizeMode="tail">
            {`Pedometer - Step Counter • ${timestamp}`}
          </Text>
        </View>

        <Pressable style={styles.chevronBtn} hitSlop={8}>
          <ChevronDown
            size={18}
            color="#1B1B1B"
            style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}
          />
        </Pressable>
      </View>

      <View style={styles.contentRow}>
        <StatItem
          icon={Footprints}
          value={formatNumber(steps)}
          iconColor="#2E6BFF"
          valueStyle={styles.stepsValue}
        />

        <View style={styles.vertDivider} />

        <StatItem
          icon={Flame}
          value={formatNumber(calories)}
          iconColor="#FF6A3D"
          valueStyle={styles.caloriesValue}
        />

        <Pressable style={styles.actionCircle} hitSlop={8}>
          <RotateCw size={18} color={theme.palette.blue} />
        </Pressable>
      </View>

      <View style={styles.progressWrap}>
        <ProgressBar progress={clamped} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(237,237,237,0.96)',
    borderRadius: 20,
    padding: 16,
    shadowColor: 'rgba(0,0,0,0.25)',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  appIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    color: '#1A1A1A',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  chevronBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vertDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(0,0,0,0.14)',
    marginHorizontal: 2,
  },
  stepsValue: {
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  caloriesValue: {
    fontSize: 18,
    lineHeight: 22,
  },
  actionCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  progressWrap: {
    marginTop: 12,
  },
});

