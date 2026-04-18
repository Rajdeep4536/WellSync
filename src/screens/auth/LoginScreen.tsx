import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { InputField } from '../../components/common/InputField';
import { GradientButton } from '../../components/common/GradientButton';
import { MobileCard } from '../../components/common/MobileCard';
import { Screen } from '../../components/common/Screen';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';
import { authScreenStyles as styles } from './authScreenStyles';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { loginWithEmail, loginWithGoogle, loading, error, setError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const canSubmit = useMemo(
    () => email.trim().length > 3 && password.length >= 8 && !loading,
    [email, password, loading],
  );

  useEffect(() => {
    setError(null);
  }, [setError]);

  return (
    <Screen contentStyle={styles.authScrollContent}>
      <View style={styles.authBlock}>
        <LinearGradient
          colors={['#F94144', '#D31B00']}
          style={styles.centeredLogo}>
          <Text style={styles.logoText}>WS</Text>
        </LinearGradient>
        <Text style={styles.screenTitle}>Welcome Back</Text>
        <Text style={styles.subtitle}>Login to your WellSync account</Text>

        <MobileCard style={styles.card}>
          <InputField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
          />

          <InputField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <GradientButton
            title="Login"
            loading={loading}
            disabled={!canSubmit}
            onPress={() => loginWithEmail(email.trim(), password)}
          />
          <GradientButton
            title="Continue with Google"
            variant="secondary"
            disabled={loading}
            onPress={loginWithGoogle}
          />
        </MobileCard>
      </View>

      <View style={styles.bottomStack}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          style={styles.footerButton}
          onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.footerText}>
            Need an account? <Text style={styles.footerLink}>Create Account</Text>
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
