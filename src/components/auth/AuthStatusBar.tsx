import React from 'react';
import { StatusBar } from 'react-native';

import { useAuthTheme } from './authTheme';
import { useScreenFocused } from './useScreenFocused';

/**
 * Status bar for auth, splash and onboarding. Unlike ThemedStatusBar it is
 * safe outside a navigator (VerifyEmail, Splash and Onboarding render straight
 * from App.tsx). Only the focused screen pushes an entry; in dark it matches
 * the global App.tsx bar exactly.
 */
export function AuthStatusBar({ backgroundColor }: { backgroundColor?: string }) {
  const a = useAuthTheme();
  const focused = useScreenFocused();
  return focused ? (
    <StatusBar
      barStyle={a.statusBar}
      backgroundColor={backgroundColor ?? a.bg}
      translucent={false}
      animated
    />
  ) : null;
}
