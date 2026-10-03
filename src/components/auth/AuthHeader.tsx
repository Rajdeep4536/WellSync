import { useScreenFocused } from './useScreenFocused';
import React, { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { authTokens } from './authTokens';
import { makeAuthStyles } from './authTheme';
import { useAuthLayout } from './AuthLayout';
import { BrandMark } from './BrandMark';
import { FadeInUp } from './FadeInUp';

type AuthHeaderProps = {
  title: string;
  subtitle?: ReactNode;
  mark?: 'walk' | 'mail' | 'none';
  markSize?: 'lg' | 'md';
  breathing?: boolean;
  halo?: boolean;
  ripples?: boolean;
  hero?: boolean;
  children?: ReactNode;
};

/** Brand mark + title + subtitle, with a staggered entrance. */
export function AuthHeader({
  title,
  subtitle,
  mark = 'walk',
  markSize = 'md',
  breathing,
  halo,
  ripples,
  hero,
  children,
}: AuthHeaderProps) {
  const { compact } = useAuthLayout();
  const styles = useStyles();
  // Native-stack keeps covered screens mounted; pause their ambient loops.
  const focused = useScreenFocused();
  const size = compact
    ? authTokens.size.markSm
    : markSize === 'lg'
    ? authTokens.size.markLg
    : authTokens.size.markMd;
  const fontSize = hero
    ? authTokens.type.hero
    : compact
    ? authTokens.type.titleCompact
    : authTokens.type.title;

  return (
    <View style={styles.root}>
      {mark !== 'none' ? (
        <BrandMark
          size={size}
          variant={mark}
          breathing={breathing}
          halo={halo}
          ripples={ripples}
          paused={!focused}
        />
      ) : null}
      <FadeInUp delay={60}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={
            hero ? authTokens.fontCap.hero : authTokens.fontCap.title
          }
          style={[
            styles.title,
            {
              fontSize,
              lineHeight: fontSize + 6,
              letterSpacing: hero ? -0.5 : -0.3,
            },
          ]}
        >
          {title}
        </Text>
      </FadeInUp>
      {subtitle ? (
        <FadeInUp delay={120}>
          <Text
            maxFontSizeMultiplier={authTokens.fontCap.body}
            style={styles.subtitle}
          >
            {subtitle}
          </Text>
        </FadeInUp>
      ) : null}
      {children ? (
        <FadeInUp delay={180} style={styles.children}>
          {children}
        </FadeInUp>
      ) : null}
    </View>
  );
}

const useStyles = makeAuthStyles(a => ({
  root: {
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontWeight: '800',
    color: a.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: authTokens.type.subtitle,
    lineHeight: 24,
    color: a.textSoft,
    textAlign: 'center',
    maxWidth: 320,
  },
  children: {
    alignItems: 'center',
    maxWidth: '100%',
  },
}));
