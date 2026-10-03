import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Mail, ShieldCheck } from 'lucide-react-native';
import React, { PropsWithChildren, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Text, TextInput, View } from 'react-native';

import {
  AuthButton,
  AuthFooterLink,
  AuthHeader,
  AuthInput,
  AuthLayout,
  BackButton,
  ErrorBanner,
  FadeInUp,
  PasswordInput,
  RequirementRow,
  authTokens,
  makeAuthStyles,
  useAuthLayout,
} from '../../components/auth';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>;

// Presentational card; reads the compact flag from AuthLayout's context.
function SignupCard({ children }: PropsWithChildren) {
  const { compact } = useAuthLayout();
  const styles = useStyles();
  return <View style={[styles.card, compact && styles.cardCompact]}>{children}</View>;
}

export function SignupScreen({ navigation }: Props) {
  const { signupWithEmail, loading, error, setError } = useAuth();
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI-only state and refs.
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const canSubmit = useMemo(
    () =>
      email.trim().length > 3 &&
      password.length >= 8 &&
      !passwordMismatch &&
      !loading,
    [email, password, passwordMismatch, loading],
  );

  useEffect(() => {
    setError(null);
  }, [setError]);

  // Display-only hint; never feeds canSubmit.
  const emailLooksOff =
    emailTouched && email.trim().length > 0 && !/^\S+@\S+\.\S+$/.test(email.trim());
  const passwordsMatch = !passwordMismatch && confirmPassword.length > 0;
  // Display-only: don't flag a mismatch while the user is still typing the copy.
  // passwordMismatch itself (and so canSubmit) is unchanged.
  const showMismatch =
    passwordMismatch && (confirmTouched || confirmPassword.length >= password.length);

  const onCreate = () => {
    // UI-only: closing the keyboard keeps a returned error banner in view.
    Keyboard.dismiss();
    signupWithEmail(email.trim(), password);
  };

  return (
    <AuthLayout
      ambient="form"
      scrollToTopOn={error}
      footer={
        <AuthFooterLink
          prompt="Already have an account?"
          action="Log in"
          onPress={() => navigation.navigate('Login')}
        />
      }>
      <View style={styles.topRow}>
        {navigation.canGoBack() && <BackButton onPress={() => navigation.goBack()} />}
      </View>

      <AuthHeader
        markSize="md"
        title="Create your account"
        subtitle="It takes less than a minute. You can start tracking right away."
      />

      <ErrorBanner message={error} />

      <FadeInUp delay={180}>
        <SignupCard>
          <AuthInput
            label="Email address"
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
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
            label="Create a password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            textContentType="newPassword"
            importantForAutofill="yes"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />

          <View style={styles.requirements} accessibilityRole="list">
            <RequirementRow met={password.length >= 8} label="At least 8 characters" />
            <RequirementRow met={passwordsMatch} label="Both passwords match" />
          </View>

          <PasswordInput
            ref={confirmRef}
            label="Type it again"
            icon={ShieldCheck}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repeat your password"
            autoComplete="new-password"
            textContentType="newPassword"
            importantForAutofill="yes"
            returnKeyType="go"
            onSubmitEditing={() => {
              if (canSubmit) onCreate();
            }}
            onBlur={() => setConfirmTouched(true)}
            errorText={showMismatch ? 'Passwords do not match.' : undefined}
            status={passwordsMatch ? 'success' : 'default'}
            statusText={passwordsMatch ? 'Passwords match' : undefined}
          />

          <AuthButton
            variant="primary"
            title="Create account"
            loadingTitle="Creating your account…"
            loading={loading}
            disabled={!canSubmit}
            sheenOnEnable
            onPress={onCreate}
          />

          {!canSubmit && !loading && (
            <FadeInUp distance={4}>
              <Text style={styles.caption} maxFontSizeMultiplier={authTokens.fontCap.body}>
                Fill in your email and a matching password to continue.
              </Text>
            </FadeInUp>
          )}
        </SignupCard>
      </FadeInUp>

      <FadeInUp delay={240}>
        <Text style={styles.caption} maxFontSizeMultiplier={authTokens.fontCap.body}>
          We'll send you an email to confirm it's you.
        </Text>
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
  requirements: {
    gap: 6,
    paddingHorizontal: 4,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: a.textSoft,
    textAlign: 'center',
  },
}));
