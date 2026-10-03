import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';
import { IconChip } from './IconChip';

type EmptyStateProps = {
  Icon: LucideIcon;
  title: string;
  subtitle?: string;
  color?: string;
};

/** Centered icon + message for empty lists (place inside a card). */
export function EmptyState({ Icon, title, subtitle, color }: EmptyStateProps) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <IconChip Icon={Icon} color={color} size={48} radius={16} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  title: {
    ...typeScale.headline,
    color: t.text,
    textAlign: 'center',
  },
  subtitle: {
    ...typeScale.footnote,
    fontWeight: '400',
    color: t.textSecondary,
    textAlign: 'center',
  },
}));
