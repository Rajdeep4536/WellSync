import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import { Keyboard, Text, useWindowDimensions, View } from 'react-native';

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
  useAuthTheme,
} from '../../components/auth';
import { AuthStackParamList } from '../../navigation/types';
import { getAuthErrorMessage, sendPasswordReset } from '../../services/authService';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function ForgotPasswordScreen({ navigation, route }: Props) {
  // Local state only, so this flow never touches the shared auth loading/error.
  const [email, setEmail] = useState(route.params?.email ?? '');
  const a = useAuthTheme();
  const styles = useStyles();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { height } = useWindowDimensions();
  const compact = height < 700;

  const trimmed = email.trim();
  const canSubmit = EMAIL_PATTERN.test(trimmed) && !sending;

  const onSend = async () => {
    Keyboard.dismiss();
    setError(null);
    setSending(true);
    try {
      await sendPasswordReset(trimmed);
      setSentTo(trimmed);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'auth/user-not-found') {
        // Same screen as success, so nobody can probe which emails have accounts.
        setSentTo(trimmed);
      } else {
        setError(getAuthErrorMessage(err));
      }
    } finally {
      setSending(false);
    }
  };

  const backToLogin = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Login');

  return (
    <AuthLayout
      ambient="form"
      scrollToTopOn={error}
      footer={
        <AuthFooterLink
          prompt="Remembered it?"
          action="Back to log in"
          onPress={backToLogin}
        />
      }>
      <View style={styles.topRow}>
        {navigation.canGoBack() && <BackButton onPress={() => navigation.goBack()} />}
      </View>

      {sentTo ? (
        <>
          <AuthHeader
            mark="mail"
            markSize="md"
            title="Check your email"
            subtitle="If an account exists for this email, we've sent a link to reset your password."
          />
          <FadeInUp delay={180}>
            <View style={[styles.card, compact && styles.cardCompact]}>
              <View style={styles.emailPill}>
                <Mail size={16} color={a.brandLink} />
                <Text
                  style={styles.emailText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={authTokens.fontCap.body}>
                  {sentTo}
                </Text>
              </View>
              <Text style={styles.caption} maxFontSizeMultiplier={authTokens.fontCap.body}>
                Open the link, choose a new password, then come back and log in. Can't find
                it? Check your Spam or Promotions folder.
              </Text>
              <AuthButton variant="primary" title="Back to log in" onPress={backToLogin} />
              <AuthButton
                variant="ghost"
                title="Send the link again"
                loading={sending}
                loadingTitle="Sending…"
                disabled={sending}
                onPress={onSend}
              />
            </View>
          </FadeInUp>
        </>
      ) : (
        <>
          <AuthHeader
            markSize="md"
            title="Forgot your password?"
            subtitle="Enter the email you signed up with and we'll send you a link to set a new one."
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
                returnKeyType="send"
                onSubmitEditing={() => {
                  if (canSubmit) onSend();
                }}
              />
              <AuthButton
                variant="primary"
                title="Send reset link"
                loadingTitle="Sending…"
                loading={sending}
                disabled={!canSubmit}
                sheenOnEnable
                onPress={onSend}
              />
              <Text style={styles.caption} maxFontSizeMultiplier={authTokens.fontCap.body}>
                Signed up with Google? You don't need a password — just use Continue with
                Google on the log in screen.
              </Text>
            </View>
          </FadeInUp>
        </>
      )}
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
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    maxWidth: '100%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: a.brandBorder,
    backgroundColor: a.brandTint,
  },
  emailText: {
    flexShrink: 1,
    color: a.text,
    fontSize: 15,
    fontWeight: '600',
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: a.textSoft,
    textAlign: 'center',
  },
}));
