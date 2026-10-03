import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useAppTheme } from './ThemeProvider';
import type { ThemeTokens } from './tokens';

/**
 * Theme-aware StyleSheet factory. Call at module level:
 *   const useStyles = makeStyles(t => ({ card: { backgroundColor: t.surface } }));
 * then inside the component: `const styles = useStyles();`
 * Styles are recreated only when the token set (light/dark) changes.
 */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: (t: ThemeTokens) => T,
) {
  return function useStyles(): T {
    const { t } = useAppTheme();
    return useMemo(() => StyleSheet.create(factory(t)), [t]);
  };
}
