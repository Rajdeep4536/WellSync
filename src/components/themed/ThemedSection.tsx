import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { typeScale } from '../../theme/tokens';
import { ThemedCard } from './ThemedCard';

type ThemedSectionProps = PropsWithChildren<{
  /** Uppercase label above the group. */
  title?: string;
  /** Optional element to the right of the title (e.g. a pill). */
  titleTrailing?: React.ReactNode;
  /** Muted note under the group. */
  footer?: string;
  /** Entrance stagger position. */
  index?: number;
  /** Insert hairline separators between children (default true). */
  separators?: boolean;
  /** Left inset of separators; 62 aligns with a ThemedListRow label after its icon. */
  separatorInset?: number;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * Grouped card (iOS-settings style) for ThemedListRow children. The card has
 * no padding so rows run edge to edge; falsy children are skipped.
 */
export function ThemedSection({
  title,
  titleTrailing,
  footer,
  index = 0,
  separators = true,
  separatorInset = 62,
  style,
  children,
}: ThemedSectionProps) {
  const styles = useStyles();
  const items = React.Children.toArray(children).filter(Boolean);

  return (
    <View style={styles.wrap}>
      {title ? (
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {titleTrailing}
        </View>
      ) : null}
      <ThemedCard index={index} style={[styles.card, style]}>
        {items.map((child, i) => (
          <React.Fragment key={i}>
            {separators && i > 0 ? (
              <View style={[styles.separator, { marginLeft: separatorInset }]} />
            ) : null}
            {child}
          </React.Fragment>
        ))}
      </ThemedCard>
      {footer ? <Text style={styles.footer}>{footer}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: {
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  title: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  card: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: t.separator,
  },
  footer: {
    ...typeScale.caption,
    color: t.textTertiary,
    paddingHorizontal: 4,
  },
}));
