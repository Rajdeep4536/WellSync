import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { radii } from '../../theme/tokens';

/** Static (non-animated) theme-aware card surface. */
export function MobileCard({ style, ...props }: ViewProps) {
  const styles = useStyles();
  return <View {...props} style={[styles.card, style]} />;
}

const useStyles = makeStyles(t => ({
  card: {
    borderRadius: radii.card,
    backgroundColor: t.surface,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    ...t.cardShadow,
  },
}));
