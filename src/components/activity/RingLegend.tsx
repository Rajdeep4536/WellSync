import { Check, type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { AnimatedNumber } from '../themed/AnimatedNumber';
import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';

export type RingLegendItem = {
  key: string;
  label: string;
  Icon: LucideIcon;
  color: string;
  value: number;
  goal: number;
  unit: string;
  format: (n: number) => string;
};

type Props = {
  items: RingLegendItem[];
};

function GoalCheck({ color }: { color: string }) {
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      damping: 12,
      stiffness: 200,
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Check size={12} color={color} strokeWidth={3} />
    </Animated.View>
  );
}

export function RingLegend({ items }: Props) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      {items.map((item, index) => {
        const pct = item.goal > 0 ? Math.round((item.value / item.goal) * 100) : 0;
        const done = pct >= 100;
        const Icon = item.Icon;
        return (
          <View
            key={item.key}
            style={[styles.column, index > 0 && styles.columnDivider]}
            accessible
            accessibilityLabel={`${item.label} ${item.format(item.value)} of ${item.format(item.goal)} ${item.unit}, ${pct} percent`}>
            <View style={styles.labelRow}>
              <Icon size={15} color={item.color} strokeWidth={2.4} />
              <Text style={styles.label} numberOfLines={1}>
                {item.label}
              </Text>
              {done ? <GoalCheck color={item.color} /> : null}
            </View>
            <AnimatedNumber
              value={item.value}
              format={item.format}
              style={[styles.value, { color: item.color }]}
              numberOfLines={1}
            />
            <Text style={styles.goal} numberOfLines={1}>
              of {item.format(item.goal)} {item.unit}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  column: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  columnDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: t.separator,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    ...typeScale.caption,
    fontWeight: '600',
    color: t.textSecondary,
    flexShrink: 1,
  },
  value: {
    ...typeScale.title2,
    marginTop: 2,
  },
  goal: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
}));
