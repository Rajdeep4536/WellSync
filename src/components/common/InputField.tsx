import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { theme } from '../../theme';

type InputFieldProps = TextInputProps & {
  label: string;
  helperText?: string;
  errorText?: string;
  rightSlot?: React.ReactNode;
};

export function InputField({
  label,
  helperText,
  errorText,
  rightSlot,
  style,
  ...props
}: InputFieldProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputShell, errorText ? styles.inputShellError : undefined]}>
        <TextInput
          {...props}
          placeholderTextColor={theme.palette.textMuted}
          style={[styles.input, style]}
        />
        {rightSlot}
      </View>
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
      {!errorText && helperText ? <Text style={styles.helper}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inputShell: {
    minHeight: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  inputShellError: {
    borderColor: 'rgba(229,39,84,0.55)',
  },
  input: {
    flex: 1,
    color: theme.palette.text,
    fontSize: 14,
  },
  helper: {
    color: theme.palette.textMuted,
    fontSize: 11,
  },
  error: {
    color: '#F28B9A',
    fontSize: 11,
  },
});
