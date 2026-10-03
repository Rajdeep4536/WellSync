import { Easing } from 'react-native';

import { theme } from '../../theme';
import {
  darkTokens,
  lightTokens,
  type ShadowStyle,
} from '../../theme/tokens';

const p = theme.palette;

/**
 * Scheme-independent design tokens shared by the auth screens: sizes, radii,
 * type scale and motion. Colours live in `authDark` / `authLight` below and
 * are read through `useAuthTheme()` (./authTheme.ts), which follows
 * `useAppTheme()`.
 */
export const authTokens = {
  brandLocations: [0, 0.5, 1],
  size: {
    control: 56,
    touch: 48,
    markLg: 96,
    markMd: 72,
    markSm: 56,
    contentMaxW: 440,
    gutter: 20,
  },
  radius: { field: 16, button: 16, card: 24, banner: 16, pill: 999 },
  type: {
    hero: 34,
    title: 28,
    titleCompact: 24,
    subtitle: 16,
    label: 14,
    input: 17,
    body: 15,
    caption: 13,
    button: 16,
  },
  fontCap: { hero: 1.3, title: 1.35, body: 1.6, input: 1.5, button: 1.4 },
  motion: {
    fast: 150,
    base: 220,
    enter: 320,
    stagger: 60,
    reducedFade: 120,
    easeOut: Easing.out(Easing.cubic),
    easeInOut: Easing.inOut(Easing.sin),
    springSoft: { damping: 14, stiffness: 180, mass: 1 },
    springPress: { damping: 18, stiffness: 340, mass: 1 },
  },
} as const;

export type AuthAmbientVariant = 'hero' | 'form' | 'verify';

type TintPair = { bg: string; border: string };

export type AuthColors = {
  scheme: 'light' | 'dark';
  isDark: boolean;
  statusBar: 'light-content' | 'dark-content';

  // Page and text (formerly theme.palette in the auth kit).
  bg: string;
  text: string;
  textSoft: string;
  textMuted: string;
  iconMuted: string;
  surface: string;
  surfaceSoft: string;
  border: string;
  divider: string;
  /** Text-weight red: footer link action. */
  primary: string;
  /** Solid red for icons / rings (flame, burst ring). */
  primaryIcon: string;
  primaryDark: string;
  accent: string;

  // Brand blue (from theme tokens `brand`).
  brandGradient: readonly string[];
  brandLight: string;
  brandSolid: string;
  brandLink: string;
  brandTint: string;
  brandBorder: string;
  brandGlow: string;
  brandShadow: ShadowStyle;

  // CTA.
  ctaGradient: readonly string[];
  ctaShadow: ShadowStyle;

  // Fields and feedback.
  focus: string;
  focusRing: string;
  error: string;
  errorText: string;
  errorTextStrong: string;
  errorBg: string;
  errorBorder: string;
  errorRing: string;
  warning: string;
  success: string;
  successBg: string;
  field: string;
  fieldBorder: string;
  placeholder: string;

  // Cards.
  card: string;
  cardBorder: string;
  cardShadow: ShadowStyle;

  // Google button (brand guideline: white with a grey hairline).
  googleBg: string;
  googleText: string;
  googleBorder: string;
  googleShadow: ShadowStyle | null;

  // Ambient glows.
  ambientBlue: string;
  ambientRed: string;
  ambientOpacity: Record<AuthAmbientVariant, number>;
  ambientRedRatio: number;

  // Welcome chips.
  chipBg: string;
  chipBorder: string;
  chipText: string;
  chipIcon: { steps: string; water: string; streaks: string };
  chipTint: { steps: TintPair; water: TintPair; streaks: TintPair };

  // Activity hero (figure colours sit on the blue disc and are shared).
  discShadow: ShadowStyle;
  badgeBg: string;
  badgeBorder: { steps: string; water: string; flame: string };
  badgeIcon: { steps: string; water: string; flame: string; flameFill: string };
  confetti: readonly [string, string, string, string, string, string];

  // Splash.
  splashGradient: readonly [string, string, string];
  splashBg: string;
  splashLogoCore: string;
  splashTitle: string;
  splashSubtitle: string;
  splashTrack: string;
  splashGlowOpacity: number;

  // Onboarding.
  onboardBg: string;
  onboardCard: string;
  onboardCardBorder: string;
  onboardCardShadow: ShadowStyle | null;
  onboardTitle: string;
  onboardSubtitle: string;
  onboardDot: string;
  onboardDotActive: string;
  onboardSkipBg: string;
  onboardSkipBorder: string;
  onboardSkipText: string;
};

/**
 * Dark auth colours. These are the approved pre-theme values, byte for byte
 * (legacy `theme.palette` + the original authTokens), not `darkTokens`.
 */
export const authDark: AuthColors = {
  scheme: 'dark',
  isDark: true,
  statusBar: 'light-content',

  bg: p.background,
  text: p.text,
  textSoft: p.textSoft,
  textMuted: p.textMuted,
  iconMuted: p.textMuted,
  surface: p.surface,
  surfaceSoft: p.surfaceSoft,
  border: p.border,
  divider: p.border,
  primary: p.primary,
  primaryIcon: p.primary,
  primaryDark: p.primaryDark,
  accent: p.accent,

  brandGradient: darkTokens.brand.gradient,
  brandLight: darkTokens.brand.onSurface,
  brandSolid: darkTokens.brand.solid,
  brandLink: darkTokens.brand.link,
  brandTint: darkTokens.brand.tint,
  brandBorder: darkTokens.brand.border,
  brandGlow: darkTokens.brand.glow,
  brandShadow: {
    shadowColor: '#3A59F0',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },

  // Darker than p.primary so 16px bold white labels clear 4.5:1 (4.7:1 / 6.6:1).
  ctaGradient: ['#E0262A', '#B81800'],
  ctaShadow: {
    shadowColor: p.primary,
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  // Focus is blue so it is never confused with error red.
  focus: '#6E91FF',
  focusRing: 'rgba(110,145,255,0.22)',
  error: p.red,
  errorText: '#F28B9A',
  errorTextStrong: '#FFD6DD',
  errorBg: 'rgba(229,39,84,0.12)',
  errorBorder: 'rgba(229,39,84,0.45)',
  errorRing: 'rgba(229,39,84,0.22)',
  warning: p.warning,
  success: p.success,
  successBg: 'rgba(49,170,64,0.14)',
  field: p.surfaceMuted,
  // 3.4:1 against the field fill (WCAG 1.4.11); p.border was 1.24:1.
  fieldBorder: '#6B717A',
  placeholder: '#6B717A',

  card: 'rgba(15,19,23,0.92)',
  cardBorder: 'rgba(255,255,255,0.06)',
  cardShadow: theme.shadow.card,

  googleBg: '#FFFFFF',
  googleText: '#1F1F1F',
  googleBorder: '#DADCE0',
  googleShadow: null,

  ambientBlue: darkTokens.brand.solid,
  ambientRed: '#F94144',
  ambientOpacity: { hero: 0.55, form: 0.35, verify: 0.45 },
  ambientRedRatio: 0.6,

  chipBg: 'rgba(255,255,255,0.06)',
  chipBorder: p.border,
  chipText: p.textSoft,
  chipIcon: {
    steps: darkTokens.brand.onSurface,
    water: p.water,
    streaks: p.primary,
  },
  chipTint: {
    steps: { bg: darkTokens.brand.tint, border: darkTokens.brand.border },
    water: { bg: 'rgba(0,141,193,0.16)', border: 'rgba(0,210,239,0.45)' },
    streaks: { bg: 'rgba(249,65,68,0.14)', border: 'rgba(249,65,68,0.45)' },
  },

  discShadow: {
    shadowColor: '#3A59F0',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  badgeBg: p.surface,
  badgeBorder: {
    steps: 'rgba(110,145,255,0.55)',
    water: 'rgba(0,210,239,0.55)',
    flame: 'rgba(249,65,68,0.55)',
  },
  badgeIcon: {
    steps: darkTokens.brand.onSurface,
    water: p.cyan,
    flame: p.primary,
    flameFill: p.accent,
  },
  confetti: [p.primary, p.warning, '#FFFFFF', p.cyan, p.accent, p.warning],

  splashGradient: ['#050506', '#101114', '#1E1210'],
  splashBg: '#050506',
  splashLogoCore: '#0D0E11',
  splashTitle: '#FFFFFF',
  splashSubtitle: '#B3B7C0',
  splashTrack: '#2A2D35',
  splashGlowOpacity: 1,

  onboardBg: '#000000',
  onboardCard: '#000000',
  onboardCardBorder: '#1D2229',
  onboardCardShadow: null,
  onboardTitle: '#FFFFFF',
  onboardSubtitle: '#8F949D',
  onboardDot: '#555B64',
  onboardDotActive: '#FF475C',
  onboardSkipBg: '#030507',
  onboardSkipBorder: '#1F2630',
  onboardSkipText: '#F2F4F7',
};

const L = lightTokens;

/**
 * Light auth colours, derived from `lightTokens`: off-white page, white cards
 * with a soft shadow, light fields and soft brand-tinted glows. Text colours
 * are tuned to clear 4.5:1 on both the page and white cards.
 */
export const authLight: AuthColors = {
  scheme: 'light',
  isDark: false,
  statusBar: 'dark-content',

  bg: '#F5F6FA',
  text: L.text,
  textSoft: L.textSecondary,
  textMuted: '#6E7487',
  iconMuted: L.textTertiary,
  surface: L.surface,
  surfaceSoft: '#ECEFF8',
  border: L.separator,
  divider: '#DADDE5',
  primary: L.primaryText,
  primaryIcon: L.primary,
  primaryDark: p.primaryDark,
  accent: L.accent,

  brandGradient: L.brand.gradient,
  brandLight: L.brand.onSurface,
  brandSolid: L.brand.solid,
  brandLink: L.brand.link,
  brandTint: L.brand.tint,
  brandBorder: L.brand.border,
  brandGlow: L.brand.glow,
  brandShadow: {
    shadowColor: '#3A59F0',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },

  ctaGradient: ['#E0262A', '#B81800'],
  ctaShadow: {
    shadowColor: '#E0262A',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },

  focus: L.brand.solid,
  focusRing: 'rgba(58,89,240,0.18)',
  error: '#D0204A',
  errorText: '#B3173F',
  errorTextStrong: '#8A1030',
  errorBg: '#FDEEF1',
  errorBorder: 'rgba(208,32,74,0.35)',
  errorRing: 'rgba(208,32,74,0.16)',
  warning: '#9A6200',
  success: '#1B7F3B',
  successBg: 'rgba(30,158,87,0.10)',
  field: '#F7F8FB',
  // ~3.2:1 against the field fill (WCAG 1.4.11), same rule as dark.
  fieldBorder: '#878D9D',
  placeholder: L.textTertiary,

  card: L.surface,
  cardBorder: 'rgba(20,24,40,0.06)',
  cardShadow: {
    shadowColor: '#1B2440',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },

  googleBg: '#FFFFFF',
  googleText: '#1F1F1F',
  googleBorder: '#DADCE0',
  googleShadow: {
    shadowColor: '#1B2440',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },

  ambientBlue: '#6E91FF',
  ambientRed: '#FF6B76',
  ambientOpacity: { hero: 0.3, form: 0.2, verify: 0.26 },
  ambientRedRatio: 0.55,

  chipBg: '#FFFFFF',
  chipBorder: '#E2E5EC',
  chipText: '#3E4456',
  chipIcon: {
    steps: L.brand.onSurface,
    water: p.water,
    streaks: L.primary,
  },
  chipTint: {
    steps: { bg: 'rgba(58,89,240,0.08)', border: 'rgba(58,89,240,0.38)' },
    water: { bg: 'rgba(0,141,193,0.08)', border: 'rgba(0,141,193,0.40)' },
    streaks: { bg: 'rgba(229,51,58,0.07)', border: 'rgba(229,51,58,0.38)' },
  },

  discShadow: {
    shadowColor: '#3A59F0',
    shadowOpacity: 0.3,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  badgeBg: '#FFFFFF',
  badgeBorder: {
    steps: 'rgba(58,89,240,0.40)',
    water: 'rgba(0,141,193,0.40)',
    flame: 'rgba(229,51,58,0.40)',
  },
  badgeIcon: {
    steps: L.brand.onSurface,
    water: p.water,
    flame: L.primary,
    flameFill: L.accent,
  },
  // No white piece: it would vanish on the light page.
  confetti: [L.primary, '#F5A300', L.purple, L.cyan, L.accent, '#F5A300'],

  splashGradient: ['#FFFFFF', '#F5F6FA', '#FFEFEA'],
  splashBg: '#FFFFFF',
  splashLogoCore: '#FFFFFF',
  splashTitle: L.text,
  splashSubtitle: L.textSecondary,
  splashTrack: '#E4E6EC',
  splashGlowOpacity: 0.7,

  onboardBg: '#F5F6FA',
  onboardCard: '#FFFFFF',
  onboardCardBorder: '#E6E8EE',
  onboardCardShadow: {
    shadowColor: '#1B2440',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  onboardTitle: L.text,
  onboardSubtitle: L.textSecondary,
  onboardDot: '#CDD1DA',
  onboardDotActive: '#FF475C',
  onboardSkipBg: '#F2F3F7',
  onboardSkipBorder: '#E2E4EA',
  onboardSkipText: '#1F2430',
};
