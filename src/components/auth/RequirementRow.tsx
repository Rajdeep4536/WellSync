import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Circle, CircleCheck } from 'lucide-react-native';

import { makeAuthStyles, useAuthTheme } from './authTheme';
import { useReduceMotion } from './useReduceMotion';

type RequirementRowProps = {
  met: boolean;
  label: string;
};

/** Display-only checklist line; colour change is a native opacity cross-fade. */
export function RequirementRow({ met, label }: RequirementRowProps) {
  const reduced = useReduceMotion();
  const a = useAuthTheme();
  const styles = useStyles();
  const on = useRef(new Animated.Value(met ? 1 : 0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const prevMet = useRef(met);

  useEffect(() => {
    const anims: Animated.CompositeAnimation[] = [
      Animated.timing(on, {
        toValue: met ? 1 : 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ];
    if (!prevMet.current && met && !reduced) {
      pop.setValue(0.8);
      anims.push(
        Animated.spring(pop, {
          toValue: 1,
          damping: 12,
          stiffness: 260,
          useNativeDriver: true,
        }),
      );
    }
    prevMet.current = met;
    anims.forEach(anim => anim.start());
    return () => anims.forEach(anim => anim.stop());
  }, [met, reduced, on, pop]);

  const off = on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${met ? 'done' : 'not yet'}`}
      style={styles.row}
    >
      <Animated.View style={[styles.iconBox, { transform: [{ scale: pop }] }]}>
        <Animated.View style={[styles.layer, { opacity: off }]}>
          <Circle size={16} color={a.iconMuted} />
        </Animated.View>
        <Animated.View style={[styles.layer, { opacity: on }]}>
          <CircleCheck size={16} color={a.success} />
        </Animated.View>
      </Animated.View>
      <View style={styles.labelBox}>
        <Animated.Text
          style={[styles.label, styles.labelMuted, { opacity: off }]}
        >
          {label}
        </Animated.Text>
        <Animated.Text
          style={[
            styles.label,
            styles.labelOn,
            styles.overlay,
            { opacity: on },
          ]}
        >
          {label}
        </Animated.Text>
      </View>
    </View>
  );
}

const useStyles = makeAuthStyles(a => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 24,
  },
  iconBox: {
    width: 16,
    height: 16,
  },
  layer: {
    ...StyleSheet.absoluteFillObject,
  },
  labelBox: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
  labelMuted: {
    color: a.textMuted,
  },
  labelOn: {
    color: a.textSoft,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
}));
