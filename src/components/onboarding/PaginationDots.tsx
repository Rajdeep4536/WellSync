import React from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '../../theme';

type PaginationDotsProps = {
  total: number;
  activeIndex: number;
};

export const PaginationDots = React.memo(function PaginationDots({
  total,
  activeIndex,
}: PaginationDotsProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, index) => (
        <View
          key={index}
          style={[styles.dot, index === activeIndex && styles.dotActive]}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.palette.surfaceSoft,
  },
  dotActive: {
    width: 22,
    borderRadius: 8,
    backgroundColor: theme.palette.primary,
  },
});
