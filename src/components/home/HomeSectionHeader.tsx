import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../../theme';

export function HomeSectionHeader({
  title,
}: {
  title: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.eyebrow}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: theme.spacing.sm,
  },
  eyebrow: {
    color: theme.palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});

