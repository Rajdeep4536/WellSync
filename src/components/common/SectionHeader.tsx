import React from 'react';
import { Text, View } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  trailing?: React.ReactNode;
};

export function SectionHeader({ eyebrow, title, trailing }: SectionHeaderProps) {
  const styles = useStyles();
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

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minWidth: 0,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    ...typeScale.overline,
    color: t.textSecondary,
    marginBottom: 4,
  },
  title: {
    ...typeScale.headline,
    color: t.text,
    flexShrink: 1,
  },
}));
