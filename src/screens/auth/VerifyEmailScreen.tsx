import React from 'react';
import { Animated, Text, View } from 'react-native';

import { GradientButton } from '../../components/common/GradientButton';
import { MobileCard } from '../../components/common/MobileCard';
import { Screen } from '../../components/common/Screen';
import { useAuth } from '../../context/AuthContext';
import { authScreenStyles as styles } from './authScreenStyles';

export function VerifyEmailScreen() {
  const {
    user,
    confirmEmailVerified,
    resendVerificationEmail,
    loading,
    error,
    logout,
  } = useAuth();

  const heroOpacity = React.useRef(new Animated.Value(0)).current;
  const heroTranslateY = React.useRef(new Animated.Value(10)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(heroTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [heroOpacity, heroTranslateY]);

  return (
    <Screen scrollable={false} contentStyle={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.center,
            styles.heroBlock,
            { opacity: heroOpacity, transform: [{ translateY: heroTranslateY }] },
          ]}>
          <Text style={styles.welcomeEmoji}>✉️</Text>
          <View>
            <Text style={styles.screenTitle}>Verify Your Email</Text>
            <Text style={styles.subtitle}>
              We&apos;ve sent a verification link to{'\n'}
              <Text style={styles.footerLink}>{user?.email ?? 'your inbox'}</Text>
            </Text>
            <Text style={styles.helper}>
              Click the link in the email to verify your account.
            </Text>
          </View>
        </Animated.View>

        <MobileCard style={styles.card}>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <GradientButton
            title="I Have Verified"
            loading={loading}
            onPress={confirmEmailVerified}
          />
          <GradientButton
            title="Resend Email"
            variant="outline"
            disabled={loading}
            onPress={resendVerificationEmail}
          />
          <GradientButton
            title="Use a Different Account"
            variant="secondary"
            disabled={loading}
            onPress={logout}
          />
        </MobileCard>
      </View>
    </Screen>
  );
}
