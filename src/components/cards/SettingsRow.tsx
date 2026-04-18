import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { theme } from '../../theme';

type SettingsRowProps = {
  label: string;
  value?: string;
  onPress?: () => void;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
};

export function SettingsRow({
  label,
  value,
  onPress,
  switchValue,
  onSwitchChange,
}: SettingsRowProps) {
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
            trackColor={{
              false: theme.palette.surfaceSoft,
              true: theme.palette.primary,
            }}
            thumbColor={theme.palette.text}
          />
        ) : (
          <>
            {value ? <Text style={styles.value}>{value}</Text> : null}
            <ChevronRight color={theme.palette.textMuted} size={16} />
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.palette.border,
  },
  label: {
    color: theme.palette.text,
    fontSize: theme.typography.body,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  value: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
  },
});
