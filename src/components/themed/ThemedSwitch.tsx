import React from 'react';
import { Switch } from 'react-native';

import { useAppTheme } from '../../theme/ThemeProvider';

type ThemedSwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** RN Switch with the token track / thumb colours. */
export function ThemedSwitch({ value, onValueChange, disabled, accessibilityLabel }: ThemedSwitchProps) {
  const { t } = useAppTheme();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ false: t.switchTrackOff, true: t.switchTrackOn }}
      thumbColor={value ? t.switchThumbOn : t.switchThumbOff}
      ios_backgroundColor={t.switchTrackOff}
    />
  );
}
