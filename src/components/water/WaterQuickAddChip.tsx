import { Droplet } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { withAlpha } from '../activity/ringMath';
import { useReduceMotion } from '../auth/useReduceMotion';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { radii, typeScale } from '../../theme/tokens';

type WaterQuickAddChipProps = {
  amount: number;
  onPress: () => void;
};

/**
 * Quick-add tile in Home's water-chip language: tinted surface, water-blue
 * glyph, spring press + a short tint flash on tap.
 */
export function WaterQuickAddChip({ amount, onPress }: WaterQuickAddChipProps) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const flash = useRef(new Animated.Value(0)).current;
  const water = t.rings.water.colors[0];

  const handlePress = () => {
    if (!reduceMotion) {
      flash.stopAnimation();
      flash.setValue(0);
      Animated.sequence([
        Animated.timing(flash, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(flash, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
    }
    onPress();
  };

  return (
    <View style={styles.cell}>
      <AnimatedPressable
        onPress={handlePress}
        android_ripple={{ color: withAlpha(water, 0.16) }}
        accessibilityRole="button"
        accessibilityLabel={`Add ${amount} millilitres of water`}
        style={[
          styles.chip,
          {
            backgroundColor: withAlpha(water, isDark ? 0.12 : 0.07),
            borderColor: withAlpha(water, isDark ? 0.28 : 0.18),
          },
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: withAlpha(water, isDark ? 0.24 : 0.16), opacity: flash },
          ]}
        />
        <Droplet color={water} size={15} />
        <Text style={[styles.amount, { color: water }]} numberOfLines={1}>
          {`+${amount}`}
        </Text>
        <Text style={styles.unit}>ml</Text>
      </AnimatedPressable>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  cell: {
    flex: 1,
    minWidth: 0,
  },
  chip: {
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  amount: {
    ...typeScale.headline,
    fontWeight: '800',
    marginTop: 2,
  },
  unit: {
    ...typeScale.caption,
    color: t.textTertiary,
    marginTop: -2,
  },
}));
