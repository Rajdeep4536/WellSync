import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Mail } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  AuthButton,
  AuthFooterLink,
  AuthHeader,
  AuthInput,
  AuthLayout,
  authTokens,
  BackButton,
  ErrorBanner,
  FadeInUp,
  makeAuthStyles,
  OrDivider,
  PasswordInput,
} from '../../components/auth';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { loginWithEmail, loginWithGoogle, loading, error, setError } = useAuth();
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = useMemo(
    () => email.trim().length > 3 && password.length >= 8 && !loading,
    [email, password, loading],
  );

  useEffect(() => {
    setError(null);
  }, [setError]);

  // UI-only state (presentational; never feeds canSubmit or auth calls).
  const passwordRef = useRef<TextInput>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [activeAction, setActiveAction] = useState<'email' | 'google' | null>(null);
  const { height } = useWindowDimensions();
  const compact = height < 700;

  const onLogin = () => {
    // UI-only: closing the keyboard keeps a returned error banner in view.
    Keyboard.dismiss();
    setActiveAction('email');
    loginWithEmail(email.trim(), password);
  };
  const onGoogle = () => {
    setActiveAction('google');
    loginWithGoogle();
  };

  const emailLoading = loading && activeAction !== 'google';
  const googleLoading = loading && activeAction === 'google';
  // Hint only: display, never blocks submit.
  const emailLooksOff =
    emailTouched && email.trim().length > 0 && !/^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <AuthLayout
      ambient="form"
      scrollToTopOn={error}
      footer={
        <AuthFooterLink
          prompt="New to WellSync?"
          action="Create an account"
          onPress={() => navigation.navigate('Signup')}
        />
      }>
      <View style={styles.topRow}>
        {navigation.canGoBack() && <BackButton onPress={() => navigation.goBack()} />}
      </View>

      <AuthHeader
        markSize="md"
        title="Welcome back"
        subtitle="Log in to see today's steps and water."
      />

      <ErrorBanner message={error} />

      <FadeInUp delay={180}>
        <View style={[styles.card, compact && styles.cardCompact]}>
          <AuthInput
            label="Email address"
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            importantForAutofill="yes"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            onBlur={() => setEmailTouched(true)}
            status={emailLooksOff ? 'warning' : 'default'}
            statusText={
              emailLooksOff
                ? "That doesn't look like an email yet — e.g. name@example.com"
                : undefined
            }
          />

          <PasswordInput
            ref={passwordRef}
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            autoComplete="current-password"
            textContentType="password"
            importantForAutofill="yes"
            returnKeyType="go"
            onSubmitEditing={() => {
              if (canSubmit) onLogin();
            }}
            helperText={
              password.length > 0 && password.length < 8
                ? `At least 8 characters (${password.length}/8)`
                : undefined
            }
          />

          <Pressable
            onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
            disabled={loading}
            hitSlop={8}
            accessibilityRole="link"
            accessibilityLabel="Forgot password? Reset it by email"
            style={({ pressed }) => [styles.forgot, pressed && styles.forgotPressed]}>
            <Text style={styles.forgotText} maxFontSizeMultiplier={authTokens.fontCap.body}>
              Forgot password?
            </Text>
          </Pressable>

          <AuthButton
            variant="primary"
            title="Log in"
            loadingTitle="Logging you in…"
            loading={emailLoading}
            disabled={!canSubmit}
            sheenOnEnable
            onPress={onLogin}
          />

          {!canSubmit && !loading && (
            <FadeInUp distance={4}>
              <Text style={styles.caption} maxFontSizeMultiplier={authTokens.fontCap.body}>
                Enter your email and a password of 8 or more characters.
              </Text>
            </FadeInUp>
          )}

          <OrDivider label="or" />

          <AuthButton
            variant="google"
            title="Continue with Google"
            disabled={loading}
            loading={googleLoading}
            onPress={onGoogle}
          />
        </View>
      </FadeInUp>
    </AuthLayout>
  );
}

const useStyles = makeAuthStyles(a => ({
  topRow: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
  },
  card: {
    gap: 16,
    padding: 20,
    borderRadius: authTokens.radius.card,
    backgroundColor: a.card,
    borderWidth: 1,
    borderColor: a.cardBorder,
    ...a.cardShadow,
  },
  cardCompact: {
    padding: 16,
    gap: 12,
  },
  forgot: {
    alignSelf: 'flex-end',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginTop: -20,
  },
  forgotPressed: {
    opacity: 0.6,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
    color: a.brandLink,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: a.textSoft,
    textAlign: 'center',
  },
}));
