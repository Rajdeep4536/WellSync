import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { theme } from '../../theme';

export function MobileCard({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surface,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.palette.border,
    ...theme.shadow.card,
  },
});
