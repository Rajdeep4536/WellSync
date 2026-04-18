import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { theme } from '../../theme';

export type CardWrapperProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  padding?: number;
}>;

/**
 * Shared "Home" card chrome: dark surface, subtle border, consistent radius/shadow.
 * Keep this single-source-of-truth to make pixel-perfect layout easier.
 */
export function CardWrapper({ children, style, padding }: CardWrapperProps) {
  return (
    <View
      style={[
        styles.card,
        {
          padding: padding ?? theme.spacing.md,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.palette.surface,
    borderRadius: theme.radius.lg, // 20px
    borderWidth: 1,
    borderColor: theme.palette.border, // #2A2F36
    ...theme.shadow.card,
  },
});

