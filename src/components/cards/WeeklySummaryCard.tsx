import React from 'react';
import { Text } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { AnimatedCard } from '../common/AnimatedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type WeeklySummaryCardProps = {
  title: string;
  value: string;
  delta: string;
  icon: LucideIcon;
  colors: [string, string];
};

export function WeeklySummaryCard({
  title,
  value,
  delta,
  icon: Icon,
  colors,
}: WeeklySummaryCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  return (
    <AnimatedCard style={styles.card}>
      <LinearGradient colors={colors} style={styles.iconWrap}>
        <Icon color={t.onAccent} size={16} />
      </LinearGradient>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.delta}>{delta}</Text>
    </AnimatedCard>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    flex: 1,
    minWidth: '47%',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    ...typeScale.caption,
    color: t.textSecondary,
  },
  value: {
    ...typeScale.title2,
    fontWeight: '800',
    color: t.text,
    marginTop: 2,
  },
  delta: {
    ...typeScale.caption,
    color: t.success,
    marginTop: 8,
  },
}));
