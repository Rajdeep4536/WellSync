import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';
import { IconChip } from './IconChip';

export type ThemedListRowProps = {
  label: string;
  sublabel?: string;
  /** Muted value text shown before the chevron. */
  value?: string;
  Icon?: LucideIcon;
  /** Icon chip accent (#RRGGBB). Defaults to t.primary (t.primaryText when destructive). */
  iconColor?: string;
  onPress?: () => void;
  disabled?: boolean;
  /** Shows a spinner in place of the trailing content. */
  loading?: boolean;
  /** Red label + icon (log out / delete). */
  destructive?: boolean;
  /** Custom trailing element (e.g. ThemedSwitch). Replaces value + chevron. */
  trailing?: React.ReactNode;
  /** Defaults to true when onPress is set and no `trailing` is given. */
  showChevron?: boolean;
  accessibilityLabel?: string;
};

/**
 * Grouped-list row for ThemedSection: icon chip, label / sublabel,
 * value + chevron or a custom trailing control. Pressed rows get a soft
 * highlight. Rows without onPress are not pressable.
 */
export function ThemedListRow({
  label,
  sublabel,
  value,
  Icon,
  iconColor,
  onPress,
  disabled,
  loading,
  destructive,
  trailing,
  showChevron,
  accessibilityLabel,
}: ThemedListRowProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const chevron = showChevron ?? (Boolean(onPress) && !trailing);
  const accent = iconColor ?? t.primary;

  const content = (pressed: boolean) => (
    <View style={[styles.row, pressed && styles.pressed, disabled && styles.disabled]}>
      {Icon ? <IconChip Icon={Icon} color={accent} size={34} /> : null}
      <View style={styles.copy}>
        <Text style={[styles.label, destructive && styles.destructive]} numberOfLines={1}>
          {label}
        </Text>
        {sublabel ? (
          <Text style={styles.sublabel} numberOfLines={2}>
            {sublabel}
          </Text>
        ) : null}
      </View>
      <View style={styles.trailing}>
        {loading ? (
          <ActivityIndicator size="small" color={destructive ? t.primaryText : t.textSecondary} />
        ) : trailing ? (
          trailing
        ) : (
          <>
            {value ? (
              <Text style={styles.value} numberOfLines={1}>
                {value}
              </Text>
            ) : null}
            {chevron ? <ChevronRight color={t.textTertiary} size={18} /> : null}
          </>
        )}
      </View>
    </View>
  );

  if (!onPress) {
    return content(false);
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(loading) }}>
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pressed: {
    backgroundColor: t.surface2,
  },
  disabled: {
    opacity: 0.5,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    ...typeScale.body,
    fontWeight: '600',
    color: t.text,
  },
  destructive: {
    color: t.primaryText,
  },
  sublabel: {
    ...typeScale.footnote,
    fontWeight: '400',
    color: t.textSecondary,
    marginTop: 1,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    maxWidth: '50%',
  },
  value: {
    ...typeScale.callout,
    color: t.textSecondary,
    flexShrink: 1,
  },
}));
