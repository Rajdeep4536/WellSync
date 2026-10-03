import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type SettingsRowProps = {
  label: string;
  value?: string;
  onPress?: () => void;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
};

/** Legacy simple settings row (theme-aware). Prefer themed/ThemedListRow. */
export function SettingsRow({
  label,
  value,
  onPress,
  switchValue,
  onSwitchChange,
}: SettingsRowProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={styles.row}
      onPress={onPress}
      disabled={!onPress && switchValue === undefined}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.trailing}>
        {switchValue !== undefined && onSwitchChange ? (
          <Switch
            value={switchValue}
            onValueChange={onSwitchChange}
            trackColor={{ false: t.switchTrackOff, true: t.switchTrackOn }}
            thumbColor={switchValue ? t.switchThumbOn : t.switchThumbOff}
          />
        ) : (
          <>
            {value ? <Text style={styles.value}>{value}</Text> : null}
            <ChevronRight color={t.textTertiary} size={16} />
          </>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: t.separator,
  },
  label: {
    ...typeScale.body,
    color: t.text,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  value: {
    ...typeScale.footnote,
    color: t.textSecondary,
  },
}));
