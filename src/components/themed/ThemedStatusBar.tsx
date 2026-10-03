import { useIsFocused } from '@react-navigation/native';
import React from 'react';
import { StatusBar } from 'react-native';

import { useAppTheme } from '../../theme/ThemeProvider';

/**
 * Per-screen status bar for screens that follow the app theme. Mount it once
 * at the top of every themed screen (tab roots and pushed stack screens).
 * When the screen blurs or unmounts, RN's StatusBar stack falls back to the
 * global light-content bar in App.tsx (still right for dark auth/onboarding).
 */
export function ThemedStatusBar() {
  const { t, isDark } = useAppTheme();
  const focused = useIsFocused();
  return focused ? (
    <StatusBar
      barStyle={isDark ? 'light-content' : 'dark-content'}
      backgroundColor={t.bg}
      translucent={false}
      animated
    />
  ) : null;
}
