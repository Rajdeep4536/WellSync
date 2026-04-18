import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type NotificationStatItemProps = {
  icon: LucideIcon;
  value: string;
  iconGradient?: readonly [string, string];
  iconColor?: string;
  iconSize?: number;
  valueStyle?: object;
};

export function StatItem({
  icon: Icon,
  value,
  iconGradient,
  iconColor,
  iconSize = 18,
  valueStyle,
}: NotificationStatItemProps) {
  const IconNode = <Icon size={iconSize} color={iconColor ?? theme.palette.primary} />;

  return (
    <View style={styles.row}>
      {iconGradient ? (
        <LinearGradient
          colors={[...iconGradient]}
          style={styles.iconBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          <Icon size={iconSize} color="#FFFFFF" />
        </LinearGradient>
      ) : (
        <View style={styles.iconWrap}>{IconNode}</View>
      )}

      <Text style={[styles.value, valueStyle]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  iconBg: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    color: '#121212',
    fontWeight: '800',
    fontSize: 20,
    lineHeight: 24,
  },
});

// Backwards-compatible name.
export { StatItem as NotificationStatItem };

