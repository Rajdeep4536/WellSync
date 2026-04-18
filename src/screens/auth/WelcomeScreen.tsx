import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { AnimatedCard } from '../../components/common/AnimatedCard';
import { GradientButton } from '../../components/common/GradientButton';
import { Screen } from '../../components/common/Screen';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParamList } from '../../navigation/types';
import { authScreenStyles as styles } from './authScreenStyles';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export function WelcomeScreen({ navigation }: Props) {
  const { loginWithGoogle, loading } = useAuth();
  const heroOpacity = React.useRef(new Animated.Value(0)).current;
  const heroTranslateY = React.useRef(new Animated.Value(10)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.timing(heroTranslateY, {
        toValue: 0,
        duration: 320,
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
          <Text style={styles.welcomeEmoji}>❤</Text>
          <View style={{ gap: 4 }}>
            <Text style={styles.title}>WellSync</Text>
            <Text style={styles.subtitle}>
              Premium health tracking for your daily movement, hydration, and recovery.
            </Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>Track steps, water, and streaks</Text>
          </View>
        </Animated.View>

        <View style={styles.bottomStack}>
          <AnimatedCard delay={60} style={styles.infoPanel}>
            <Text style={styles.helperCentered}>
              Built around clean daily goals, progress rings, and lightweight trends.
            </Text>
          </AnimatedCard>
          <GradientButton
            title="Continue with Email"
            onPress={() => navigation.navigate('Signup')}
          />
          <GradientButton
            title="Continue with Google"
            variant="secondary"
            loading={loading}
            onPress={loginWithGoogle}
          />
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
      </View>
    </Screen>
  );
}
