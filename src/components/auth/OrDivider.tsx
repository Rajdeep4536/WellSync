import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { makeAuthStyles } from './authTheme';

type OrDividerProps = {
  label?: string;
};

/** Decorative "or" separator between sign-in options. */
export function OrDivider({ label = 'or' }: OrDividerProps) {
  const styles = useStyles();
  return (
    <View
      style={styles.row}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <View style={styles.line} />
      <Text style={styles.label}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

const useStyles = makeAuthStyles(a => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: a.divider,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: a.textMuted,
  },
}));
