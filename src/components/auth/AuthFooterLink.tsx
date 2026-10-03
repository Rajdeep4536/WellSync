import React, { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeAuthStyles } from './authTheme';

type AuthFooterLinkProps = {
  prompt: string;
  action: string;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
};

/** "Already have an account? Log in" style link. onPress and disabled pass straight through. */
export function AuthFooterLink({
  prompt,
  action,
  onPress,
  icon,
  disabled,
}: AuthFooterLinkProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="link"
      accessibilityLabel={`${prompt} ${action}`.trim()}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.root,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {({ pressed }) => (
        <View style={styles.row}>
          {icon}
          <Text style={styles.prompt}>
            {prompt ? `${prompt} ` : ''}
            <Text style={[styles.action, pressed && styles.underline]}>
              {action}
            </Text>
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeAuthStyles(a => ({
  root: {
    minHeight: 48,
    paddingHorizontal: 16,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prompt: {
    fontSize: 15,
    lineHeight: 20,
    color: a.textSoft,
    textAlign: 'center',
  },
  action: {
    fontSize: 15,
    fontWeight: '700',
    color: a.primary,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
}));
