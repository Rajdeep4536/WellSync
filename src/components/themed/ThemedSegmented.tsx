import type { LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  Text,
  View,
} from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { lightCardShadow, typeScale } from '../../theme/tokens';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  Icon?: LucideIcon;
};

type Props<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
};

const PADDING = 3;

export function ThemedSegmented<T extends string>({ options, value, onChange }: Props<T>) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const hasPositioned = useRef(false);

  const count = Math.max(options.length, 1);
  const segmentWidth = trackWidth > 0 ? (trackWidth - PADDING * 2) / count : 0;
  const selectedIndex = Math.max(
    0,
    options.findIndex(o => o.value === value),
  );

  useEffect(() => {
    if (segmentWidth <= 0) {
      return;
    }
    const toValue = selectedIndex * segmentWidth;
    // First layout (and reduced motion) jumps; later changes spring.
    if (!hasPositioned.current || reduceMotion) {
      hasPositioned.current = true;
      translateX.setValue(toValue);
      return;
    }
    Animated.spring(translateX, {
      toValue,
      damping: 20,
      stiffness: 240,
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, segmentWidth, selectedIndex, translateX]);

  const onLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View style={styles.track} onLayout={onLayout} accessibilityRole="radiogroup">
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            { width: segmentWidth, transform: [{ translateX }] },
          ]}
        />
      ) : null}
      {options.map(option => {
        const selected = option.value === value;
        const color = selected ? t.text : t.textSecondary;
        const Icon = option.Icon;
        return (
          <Pressable
            key={option.value}
            style={styles.segment}
            onPress={() => {
              if (!selected) {
                onChange(option.value);
              }
            }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            hitSlop={4}>
            {Icon ? <Icon size={14} color={color} /> : null}
            <Text
              style={[styles.label, { color }, selected && styles.labelSelected]}
              numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  track: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: t.surface3,
    borderRadius: 12,
    padding: PADDING,
  },
  thumb: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: 10,
    backgroundColor: t.surfaceElevated,
    ...lightCardShadow,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 0,
  },
  label: {
    ...typeScale.callout,
  },
  labelSelected: {
    fontWeight: '600',
  },
}));
