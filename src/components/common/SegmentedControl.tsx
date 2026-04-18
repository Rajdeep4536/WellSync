import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '../../theme';

type SegmentedControlProps<T extends string> = {
  options: T[];
  value: T;
  onChange: (value: T) => void;
  uppercase?: boolean;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  uppercase = true,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.container}>
      {options.map(option => {
        const isActive = option === value;

        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[styles.button, isActive && styles.activeButton]}>
            <Text style={[styles.label, isActive && styles.activeLabel]}>{uppercase ? option.toUpperCase() : option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: theme.palette.surfaceMuted,
    borderRadius: theme.radius.pill,
    padding: 8,
  },
  button: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeButton: {
    backgroundColor: theme.palette.surfaceSoft,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  activeLabel: {
    color: theme.palette.text,
  },
});
