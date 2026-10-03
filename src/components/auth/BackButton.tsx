import React from 'react';
import { Pressable } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';

import { makeAuthStyles, useAuthTheme } from './authTheme';

type BackButtonProps = {
  onPress: () => void;
};

/** Round back affordance. Render only when navigation.canGoBack(). */
export function BackButton({ onPress }: BackButtonProps) {
  const a = useAuthTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      <ChevronLeft size={24} color={a.text} />
    </Pressable>
  );
}

const useStyles = makeAuthStyles(a => ({
  root: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: a.surface,
    borderWidth: 1,
    borderColor: a.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
}));
