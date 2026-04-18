import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../../theme';

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  trailing?: React.ReactNode;
};

export function SectionHeader({ eyebrow, title, trailing }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} numberOfLines={2} ellipsizeMode="tail">
          {title}
        </Text>
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    minWidth: 0,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    color: theme.palette.text,
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
});
