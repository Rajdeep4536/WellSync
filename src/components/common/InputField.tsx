import React, { useState } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';

import { withAlpha } from '../activity/ringMath';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { radii, typeScale } from '../../theme/tokens';

type InputFieldProps = TextInputProps & {
  label: string;
  helperText?: string;
  errorText?: string;
  rightSlot?: React.ReactNode;
  /** Optional icon / element before the input. */
  leftSlot?: React.ReactNode;
};

/** Theme-aware labelled text input with focus ring, helper and error text. */
export function InputField({
  label,
  helperText,
  errorText,
  rightSlot,
  leftSlot,
  style,
  onFocus,
  onBlur,
  ...props
}: InputFieldProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          focused ? styles.inputShellFocused : undefined,
          errorText ? styles.inputShellError : undefined,
        ]}>
        {leftSlot}
        <TextInput
          {...props}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          placeholderTextColor={t.textTertiary}
          selectionColor={t.primary}
          style={[styles.input, style]}
        />
        {rightSlot}
      </View>
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
      {!errorText && helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrapper: {
    gap: 8,
  },
  label: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  inputShell: {
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: t.surface2,
    borderWidth: 1,
    borderColor: t.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },
  inputShellFocused: {
    borderColor: withAlpha(t.primary, 0.6),
    backgroundColor: t.surface,
  },
  inputShellError: {
    borderColor: withAlpha(t.primary, 0.75),
  },
  input: {
    flex: 1,
    color: t.text,
    fontSize: 15,
    paddingVertical: 12,
  },
  helper: {
    ...typeScale.caption,
    color: t.textTertiary,
  },
  error: {
    ...typeScale.caption,
    color: t.primaryText,
  },
}));
