import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { InputField } from '../../components/common/InputField';
import { GradientButton } from '../../components/common/GradientButton';
import { MobileCard } from '../../components/common/MobileCard';
import { Screen } from '../../components/common/Screen';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';
import { authScreenStyles as styles } from './authScreenStyles';

type Props = NativeStackScreenProps<AuthStackParamList, 'Signup'>;

export function SignupScreen({ navigation }: Props) {
  const { signupWithEmail, loading, error, setError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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

  const helperText = passwordMismatch ? 'Passwords do not match.' : 'Use at least 8 characters.';

  return (
    <Screen contentStyle={styles.authScrollContent}>
      <View style={styles.authBlock}>
        <Text style={styles.screenTitle}>Create Account</Text>
        <Text style={styles.subtitle}>Join WellSync to start tracking your health</Text>

        <MobileCard style={styles.card}>
          <InputField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          <InputField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />
          <InputField
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="••••••••"
            secureTextEntry
            errorText={passwordMismatch ? 'Passwords do not match.' : undefined}
            helperText={!passwordMismatch ? helperText : undefined}
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <GradientButton
            title="Create Account"
            loading={loading}
            disabled={!canSubmit}
            onPress={() => signupWithEmail(email.trim(), password)}
          />
        </MobileCard>
      </View>

      <View style={styles.bottomStack}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          style={styles.footerButton}
          onPress={() => navigation.navigate('Login')}>
          <Text style={styles.footerText}>
            Already have an account? <Text style={styles.footerLink}>Login</Text>
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
