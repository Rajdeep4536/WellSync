import { ChevronDown } from 'lucide-react-native';
import React, { PropsWithChildren, useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';

type DisclosureValueProps = {
  value: string;
  open: boolean;
  /** Value + chevron colour. */
  color: string;
};

/** Trailing "value ⌄" for a ThemedListRow; the chevron flips when open. */
export function DisclosureValue({ value, open, color }: DisclosureValueProps) {
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const rotation = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      rotation.setValue(open ? 1 : 0);
      return;
    }
    Animated.timing(rotation, {
      toValue: open ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [open, reduceMotion, rotation]);

  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <View style={styles.row}>
      <Text style={[styles.value, { color }]} numberOfLines={1}>
        {value}
      </Text>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <ChevronDown color={color} size={16} />
      </Animated.View>
    </View>
  );
}

/** Fades + slides its children in on mount (inline option panels). */
export function RevealPanel({ children }: PropsWithChildren) {
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, reduceMotion]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] });

  return (
    <Animated.View style={[styles.panel, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  value: {
    ...typeScale.callout,
    fontWeight: '700',
  },
  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 2,
  },
}));
