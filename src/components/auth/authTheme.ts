import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '../../theme/ThemeProvider';
import { AuthColors, authDark, authLight } from './authTokens';

/** Auth colours for the current app scheme (system by default). */
export function useAuthTheme(): AuthColors {
  const { isDark } = useAppTheme();
  return isDark ? authDark : authLight;
}

/**
 * Theme-aware StyleSheet factory for the auth kit, like `makeStyles` but fed
 * the auth colour set. Styles are rebuilt only when the scheme flips.
 */
export function makeAuthStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: (a: AuthColors) => T,
) {
  return function useStyles(): T {
    const a = useAuthTheme();
    return useMemo(() => StyleSheet.create(factory(a)), [a]);
  };
}
