import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';

import { theme } from '../../theme';

type HomeStatItemProps = {
  Icon: LucideIcon;
  iconColors: readonly [string, string];
  value: string;
  unit?: string;
  subtitle?: string;
};

export function HomeStatItem({ Icon, iconColors, value, unit, subtitle }: HomeStatItemProps) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[iconColors[0], iconColors[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconBg}>
        <Icon size={16} color="#FFFFFF" />
      </LinearGradient>
      <View style={styles.copy}>
        <Text style={styles.valueText} numberOfLines={1} ellipsizeMode="tail">
          {value}
          {unit ? <Text style={styles.unitText}>{unit}</Text> : null}
        </Text>
        {subtitle ? <Text style={styles.subText}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  iconBg: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0 },
  valueText: {
    color: theme.palette.text,
    fontWeight: '800',
    fontSize: 18,
    lineHeight: 22,
  },
  unitText: {
    color: theme.palette.textMuted,
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 4,
  },
  subText: {
    color: theme.palette.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
});

