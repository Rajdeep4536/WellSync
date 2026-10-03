import { ChevronLeft } from 'lucide-react-native';
import React from 'react';
import { Animated, Text, View } from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';
import { ThemedIconButton } from './ThemedIconButton';
import { useEntrance } from './useEntrance';

type ThemedHeaderProps = {
  title: string;
  /** Small uppercase line above the title (e.g. a date or section). */
  overline?: string;
  /** Muted line under the title. */
  subtitle?: string;
  /** Renders a circular back button and the compact title size. */
  onBack?: () => void;
  backLabel?: string;
  /** Right-side content (ThemedIconButton, pill, ...). */
  trailing?: React.ReactNode;
  /** Entrance stagger position (default 0). */
  index?: number;
};

/**
 * Screen header in Home's language. Tab roots: overline + large title.
 * Pushed screens (onBack): back button + title1.
 */
export function ThemedHeader({
  title,
  overline,
  subtitle,
  onBack,
  backLabel = 'Go back',
  trailing,
  index = 0,
}: ThemedHeaderProps) {
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(index, reduceMotion);
  const compact = Boolean(onBack);

  return (
    <Animated.View style={[styles.wrap, entrance]}>
      {onBack ? (
        <View style={styles.topRow}>
          <ThemedIconButton Icon={ChevronLeft} onPress={onBack} accessibilityLabel={backLabel} />
          {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
        </View>
      ) : null}
      <View style={styles.row}>
        <View style={styles.copy}>
          {overline ? <Text style={styles.overline}>{overline}</Text> : null}
          <Text
            style={compact ? styles.titleCompact : styles.title}
            accessibilityRole="header"
            numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {!onBack && trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: {
    marginTop: 4,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  copy: {
    flexShrink: 1,
    flexGrow: 1,
  },
  overline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  title: {
    ...typeScale.largeTitle,
    color: t.text,
    marginTop: 2,
  },
  titleCompact: {
    ...typeScale.title1,
    color: t.text,
    marginTop: 2,
  },
  subtitle: {
    ...typeScale.callout,
    fontWeight: '400',
    color: t.textSecondary,
    marginTop: 4,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    // Never squeeze trailing pills/buttons; the title wraps instead.
    flexShrink: 0,
  },
}));
