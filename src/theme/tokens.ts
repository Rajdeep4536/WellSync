import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Semantic design tokens for the light and dark app themes.
 *
 * Read them through `useAppTheme().t` (src/theme/ThemeProvider.tsx) or
 * `makeStyles(t => ...)` (src/theme/makeStyles.ts). The legacy static
 * `theme` export in ./index.ts stays dark-only for screens that have not
 * migrated yet.
 */

export type GradientPair = [string, string];

export type RingPalette = {
  colors: GradientPair;
  lapColors: GradientPair;
  trackColor: string;
};

export type ShadowStyle = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOpacity' | 'shadowRadius' | 'shadowOffset' | 'elevation'
>;

/** Launcher-icon blue (drawable/ic_app_logo.xml), used by auth/onboarding. */
export type BrandTokens = {
  /** Tile / disc gradient (3 stops, see brandLocations in authTokens). */
  gradient: [string, string, string];
  solid: string;
  /** Brand blue for icons/rings drawn on the page background or a card. */
  onSurface: string;
  /** Text link colour. */
  link: string;
  tint: string;
  border: string;
  glow: string;
};

export type TintKey = 'steps' | 'water' | 'active' | 'calories' | 'weight' | 'streak';

export type ThemeTokens = {
  scheme: 'light' | 'dark';
  bg: string;
  backdropWash: GradientPair;
  surface: string;
  surfaceHero: GradientPair;
  surfaceElevated: string;
  surface2: string;
  surface3: string;
  border: string;
  separator: string;
  cardHighlight: GradientPair | null;
  text: string;
  textSecondary: string;
  textTertiary: string;
  onAccent: string;
  primary: string;
  primaryText: string;
  primaryGradient: GradientPair;
  primarySoft: string;
  accent: string;
  success: string;
  warning: string;
  cyan: string;
  purple: string;
  overlay: string;
  switchTrackOff: string;
  switchTrackOn: string;
  switchThumbOn: string;
  switchThumbOff: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabInactive: string;
  caloriesPillBg: string;
  caloriesPillText: string;
  tint: Record<TintKey, string>;
  weightGradient: GradientPair;
  scoreGradient: GradientPair;
  ringGlowOpacity: number;
  rings: {
    steps: RingPalette;
    water: RingPalette;
    active: RingPalette;
  };
  cardShadow: ShadowStyle;
  heroShadow: ShadowStyle;
  brand: BrandTokens;
};

const LIGHT_CARD_SHADOW: ShadowStyle = {
  shadowColor: '#1B2440',
  shadowOpacity: 0.07,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

const LIGHT_HERO_SHADOW: ShadowStyle = {
  ...LIGHT_CARD_SHADOW,
  shadowOpacity: 0.1,
  shadowRadius: 24,
  elevation: 5,
};

// Dark mode gets depth from layered surfaces + hairline + cardHighlight;
// Android elevation looks muddy on dark backgrounds.
const DARK_SHADOW: ShadowStyle = { shadowOpacity: 0, elevation: 0 };

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    Object.values(obj as Record<string, unknown>).forEach(v => deepFreeze(v));
    Object.freeze(obj);
  }
  return obj;
}

export const lightTokens: ThemeTokens = deepFreeze<ThemeTokens>({
  scheme: 'light',
  bg: '#F2F3F7',
  backdropWash: ['#FFE9EE', 'rgba(242,243,247,0)'],
  surface: '#FFFFFF',
  surfaceHero: ['#FFFFFF', '#FBFBFD'],
  surfaceElevated: '#FFFFFF',
  surface2: '#F4F5F9',
  surface3: '#E8EAF0',
  border: 'rgba(20,24,40,0.07)',
  separator: '#E2E4EA',
  cardHighlight: null,
  text: '#0E1018',
  textSecondary: '#5E6476',
  textTertiary: '#8A90A0',
  onAccent: '#FFFFFF',
  primary: '#E5333A',
  primaryText: '#C9252C',
  primaryGradient: ['#F94144', '#D31B00'],
  primarySoft: 'rgba(229,51,58,0.10)',
  accent: '#F2602B',
  success: '#1E9E57',
  warning: '#D48800',
  cyan: '#0FA3C7',
  purple: '#8B4DEB',
  overlay: 'rgba(14,16,24,0.40)',
  switchTrackOff: '#D5D9E2',
  switchTrackOn: 'rgba(229,51,58,0.45)',
  switchThumbOn: '#E5333A',
  switchThumbOff: '#FFFFFF',
  tabBarBg: 'rgba(255,255,255,0.97)',
  tabBarBorder: '#E3E6EE',
  tabInactive: '#8A90A0',
  caloriesPillBg: '#FFF1E8',
  caloriesPillText: '#C2470F',
  tint: {
    steps: '#FFF0F3',
    water: '#EDF6FF',
    active: '#F0F9E8',
    calories: '#FFF3EA',
    weight: '#E9FAF5',
    streak: '#FFF7E3',
  },
  weightGradient: ['#12B8A6', '#1EDDA2'],
  scoreGradient: ['#FF9500', '#FF5E3A'],
  ringGlowOpacity: 0,
  rings: {
    steps: {
      colors: ['#F2134F', '#FF4D7A'],
      lapColors: ['#B5093A', '#E0124B'],
      trackColor: 'rgba(242,19,79,0.14)',
    },
    water: {
      colors: ['#007AFF', '#38B6FF'],
      lapColors: ['#0055C2', '#0A6FE0'],
      trackColor: 'rgba(0,122,255,0.14)',
    },
    active: {
      colors: ['#4DB51A', '#8BD62A'],
      lapColors: ['#33870F', '#4DB51A'],
      trackColor: 'rgba(77,181,26,0.16)',
    },
  },
  cardShadow: LIGHT_CARD_SHADOW,
  heroShadow: LIGHT_HERO_SHADOW,
  brand: {
    gradient: ['#6E91FF', '#3A59F0', '#161EA8'],
    solid: '#3A59F0',
    onSurface: '#3A59F0',
    link: '#2F4FE0',
    tint: 'rgba(58,89,240,0.08)',
    border: 'rgba(58,89,240,0.32)',
    glow: 'rgba(58,89,240,0.18)',
  },
});

export const darkTokens: ThemeTokens = deepFreeze<ThemeTokens>({
  scheme: 'dark',
  bg: '#0A0B10',
  backdropWash: ['rgba(250,17,79,0.16)', 'rgba(10,11,16,0)'],
  surface: '#16181F',
  surfaceHero: ['#1C1F28', '#13151C'],
  surfaceElevated: '#252833',
  surface2: '#1E212A',
  surface3: '#272B36',
  border: 'rgba(255,255,255,0.07)',
  separator: '#262A34',
  cardHighlight: ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0)'],
  text: '#F5F6FA',
  textSecondary: '#A8AEBC',
  textTertiary: '#727A8C',
  onAccent: '#FFFFFF',
  primary: '#FF4F57',
  primaryText: '#FF6B72',
  primaryGradient: ['#FF5A5F', '#E0261B'],
  primarySoft: 'rgba(255,79,87,0.16)',
  accent: '#FF8A3D',
  success: '#34D27B',
  warning: '#FFB340',
  cyan: '#40D3F5',
  purple: '#BF5AF2',
  overlay: 'rgba(0,0,0,0.65)',
  switchTrackOff: '#3A3F46',
  switchTrackOn: 'rgba(255,79,87,0.45)',
  switchThumbOn: '#FF4F57',
  switchThumbOff: '#9CA3AF',
  tabBarBg: 'rgba(15,17,23,0.97)',
  tabBarBorder: '#1D212B',
  tabInactive: '#727A8C',
  caloriesPillBg: '#2A1810',
  caloriesPillText: '#FF9A66',
  tint: {
    steps: '#22141A',
    water: '#121B27',
    active: '#151F12',
    calories: '#221A13',
    weight: '#10201D',
    streak: '#221D10',
  },
  weightGradient: ['#00D2EF', '#1EDDA2'],
  scoreGradient: ['#FFB340', '#FF6A3D'],
  ringGlowOpacity: 0.2,
  rings: {
    steps: {
      colors: ['#FA114F', '#FF5E83'],
      lapColors: ['#B80D3A', '#E8164F'],
      trackColor: 'rgba(250,17,79,0.22)',
    },
    water: {
      colors: ['#0A84FF', '#5AC8FA'],
      lapColors: ['#0062CC', '#0A84FF'],
      trackColor: 'rgba(10,132,255,0.24)',
    },
    active: {
      colors: ['#92E82A', '#C3FF4F'],
      lapColors: ['#5FA516', '#92E82A'],
      trackColor: 'rgba(146,232,42,0.22)',
    },
  },
  cardShadow: DARK_SHADOW,
  heroShadow: DARK_SHADOW,
  brand: {
    gradient: ['#6E91FF', '#3A59F0', '#161EA8'],
    solid: '#3A59F0',
    onSurface: '#6E91FF',
    link: '#8FA8FF',
    tint: 'rgba(110,145,255,0.12)',
    border: 'rgba(110,145,255,0.40)',
    glow: 'rgba(58,89,240,0.35)',
  },
});

/** Light-mode card shadow, also used by the segmented thumb in both modes. */
export const lightCardShadow: ShadowStyle = LIGHT_CARD_SHADOW;

const TABULAR: TextStyle['fontVariant'] = ['tabular-nums'];

export const typeScale = deepFreeze({
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5, fontVariant: TABULAR },
  title1: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.3, fontVariant: TABULAR },
  title2: { fontSize: 20, lineHeight: 26, fontWeight: '700', fontVariant: TABULAR },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: TABULAR },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400', fontVariant: TABULAR },
  callout: { fontSize: 14, lineHeight: 19, fontWeight: '500', fontVariant: TABULAR },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '500', fontVariant: TABULAR },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', fontVariant: TABULAR },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontVariant: TABULAR,
  },
} satisfies Record<string, TextStyle>);

export type TypeScaleKey = keyof typeof typeScale;

export const radii = deepFreeze({
  sm: 12,
  md: 16,
  lg: 20,
  card: 24,
  hero: 28,
  pill: 999,
} as const);

export const motion = deepFreeze({
  entrance: {
    duration: 320,
    stepMs: 60,
    maxIndex: 8,
    spring: { damping: 18, stiffness: 170, mass: 0.9 },
    fromY: 14,
  },
  ringFill: 1100,
  ringStagger: 120,
  ringStart: 180,
  ringUpdate: 600,
  countUp: 900,
  countUpUpdate: 450,
} as const);
