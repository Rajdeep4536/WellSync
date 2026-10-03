import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import {
  ActivityChips,
  ActivityHero,
  AuthButton,
  AuthFooterLink,
  AuthHeader,
  AuthLayout,
  ErrorBanner,
  FadeInUp,
  OrDivider,
  authTokens,
  makeAuthStyles,
  useActivityClock,
  useAuthLayout,
  useReduceMotion,
  useScreenFocused,
} from '../../components/auth';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export function WelcomeScreen({ navigation }: Props) {
  const { loginWithGoogle, loading, error } = useAuth();
  const styles = useStyles();
  // UI-only: show `error` here only after Google was tried from this screen, so a
  // leftover error from Login/Signup is not shown after navigating back.
  const [googleTried, setGoogleTried] = useState(false);
  const onGoogle = () => {
    setGoogleTried(true);
    loginWithGoogle();
  };
  const goTo = (route: 'Signup' | 'Login') => {
    setGoogleTried(false);
    navigation.navigate(route);
  };

  return (
    <AuthLayout
      ambient="hero"
      footer={
        <FadeInUp delay={360} style={styles.footer}>
          <ErrorBanner message={googleTried ? error : null} />
          <AuthButton
            variant="google"
            title="Continue with Google"
            loading={loading}
            onPress={onGoogle}
          />
          <OrDivider label="or" />
          <AuthButton
            variant="primary"
            title="Sign up with email"
            leftIcon={<Mail color="#FFFFFF" size={20} />}
            disabled={loading}
            onPress={() => goTo('Signup')}
          />
          <AuthFooterLink
            prompt="Already have an account?"
            action="Log in"
            disabled={loading}
            onPress={() => goTo('Login')}
          />
          <Text style={styles.finePrint} maxFontSizeMultiplier={authTokens.fontCap.body}>
            Built around simple daily goals and gentle progress.
          </Text>
        </FadeInUp>
      }>
      <WelcomeHero />
    </AuthLayout>
  );
}

/**
 * Presentational hero. Rendered inside AuthLayout so useAuthLayout() sees the
 * real compact flag (AuthLayout is the provider).
 */
function WelcomeHero() {
  const { compact } = useAuthLayout();
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const reduced = useReduceMotion();
  const focused = useScreenFocused();
  const tiny = height < 560;
  const clock = useActivityClock({
    running: focused && !reduced && !tiny,
    reduced,
  });

  return (
    <View style={[styles.hero, compact && styles.heroCompact]}>
      {tiny ? null : (
        <FadeInUp delay={0} distance={12}>
          <ActivityHero clock={clock} />
        </FadeInUp>
      )}
      <AuthHeader
        hero
        markSize="lg"
        breathing
        halo={false}
        mark={tiny ? 'walk' : 'none'}
        title="WellSync"
        subtitle="Your steps, water and streaks — all in one simple place."
      >
        {!compact ? <ActivityChips clock={clock} highlight={!reduced} /> : null}
      </AuthHeader>
    </View>
  );
}

const useStyles = makeAuthStyles(a => ({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  heroCompact: {
    gap: 12,
  },
  footer: {
    gap: 12,
  },
  finePrint: {
    fontSize: 12,
    lineHeight: 17,
    color: a.textMuted,
    textAlign: 'center',
  },
}));
