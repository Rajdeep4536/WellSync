import { palette } from './palette';
import { spacing } from './spacing';
import { typography } from './typography';

export const theme = {
  palette,
  spacing,
  typography,
  radius: {
    xs: 10,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 24,
    pill: 999,
  },
  shadow: {
    card: {
      shadowColor: '#000000',
      shadowOpacity: 0.18,
      shadowOffset: { width: 0, height: 10 },
      shadowRadius: 16,
      elevation: 8,
    },
  },
} as const;
