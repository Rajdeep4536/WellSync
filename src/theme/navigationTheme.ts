import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

import type { ThemeTokens } from './tokens';

export function buildNavTheme(t: ThemeTokens, isDark: boolean): Theme {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: t.bg,
      card: t.surface,
      border: t.separator,
      primary: t.primary,
      text: t.text,
      notification: t.primary,
    },
  };
}
