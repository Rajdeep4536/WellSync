import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import { ThemeTokens, darkTokens, lightTokens } from './tokens';

export type ThemeMode = 'system' | 'light' | 'dark';

/** Local-only persistence key. Never synced to Firestore. */
export const THEME_MODE_KEY = '@wellsync/themeMode';

type ThemeCtx = {
  mode: ThemeMode;
  scheme: 'light' | 'dark';
  isDark: boolean;
  t: ThemeTokens;
  hydrated: boolean;
  setMode: (m: ThemeMode) => void;
};

const noop = () => {};

const DEFAULT_CTX: ThemeCtx = Object.freeze({
  mode: 'system' as ThemeMode,
  scheme: 'dark' as const,
  isDark: true,
  t: darkTokens,
  hydrated: true,
  setMode: noop,
});

const ThemeContext = createContext<ThemeCtx | null>(null);

function isThemeMode(v: unknown): v is ThemeMode {
  return v === 'system' || v === 'light' || v === 'dark';
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_MODE_KEY);
        if (mounted && isThemeMode(stored)) {
          setModeState(stored);
        }
      } catch {
        // Ignore: fall back to following the system scheme.
      } finally {
        if (mounted) {
          setHydrated(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(THEME_MODE_KEY, m).catch(() => {});
  }, []);

  // A null / unspecified system scheme resolves to dark (the pre-theme look).
  const scheme: 'light' | 'dark' =
    mode === 'system' ? (sys === 'light' ? 'light' : 'dark') : mode;

  const value = useMemo<ThemeCtx>(
    () => ({
      mode,
      scheme,
      isDark: scheme === 'dark',
      t: scheme === 'dark' ? darkTokens : lightTokens,
      hydrated,
      setMode,
    }),
    [mode, scheme, hydrated, setMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Current theme. Outside a ThemeProvider returns a frozen dark default. */
export function useAppTheme(): ThemeCtx {
  return useContext(ThemeContext) ?? DEFAULT_CTX;
}

/**
 * Forces a scheme for a subtree (e.g. `<ForcedScheme scheme="dark">` around
 * auth once it migrates). Keeps the parent's mode/setMode/hydrated.
 */
export function ForcedScheme({
  scheme,
  children,
}: PropsWithChildren<{ scheme: 'light' | 'dark' }>) {
  const parent = useAppTheme();
  const value = useMemo<ThemeCtx>(
    () => ({
      ...parent,
      scheme,
      isDark: scheme === 'dark',
      t: scheme === 'dark' ? darkTokens : lightTokens,
    }),
    [parent, scheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
