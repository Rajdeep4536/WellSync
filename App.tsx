import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { LogBox, StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedbackHosts } from './src/components/feedback';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { useDailyReset } from './src/hooks/useDailyReset';
import { useFunNudges } from './src/hooks/useFunNudges';
import { useHealthSync } from './src/hooks/useHealthSync';
import { useSteps } from './src/hooks/useSteps';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthNavigator } from './src/navigation/AuthNavigator';
import waterReminderService, {
  restoreReminderScheduleFromCloud as restoreWaterReminderScheduleFromCloud,
} from './src/services/waterReminderService';
import { VerifyEmailScreen } from './src/screens/auth/VerifyEmailScreen';
import {
  HAS_SEEN_ONBOARDING_KEY,
  OnboardingScreen,
} from './src/screens/onboarding/OnboardingScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { markIntroDone } from './src/theme/introGate';
import { palette } from './src/theme/palette';
import { ThemeProvider, useAppTheme } from './src/theme/ThemeProvider';

function AppShell(): React.JSX.Element {
  const { isAuthReady, user, requiresEmailVerification } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const [hasCompletedSplash, setHasCompletedSplash] = useState(false);
  const { hydrated: themeHydrated } = useAppTheme();
  useSteps(!!user && !requiresEmailVerification);
  useDailyReset();
  useHealthSync();
  useFunNudges();

  useEffect(() => {
    const restoreSchedule =
      restoreWaterReminderScheduleFromCloud ??
      waterReminderService?.restoreReminderScheduleFromCloud ??
      waterReminderService?.restoreReminderScheduoleFromCloud ??
      waterReminderService?.restorereminderscheduolefromcloud;

    if (!restoreSchedule) {
      return;
    }

    if (!user || requiresEmailVerification) {
      restoreSchedule('').catch(() => {});
      return;
    }
    restoreSchedule(user.uid).catch(() => {});
  }, [requiresEmailVerification, user]);

  useEffect(() => {
    let mounted = true;
    const loadFlag = async () => {
      try {
        const value = await AsyncStorage.getItem(HAS_SEEN_ONBOARDING_KEY);
        if (mounted) {
          setHasSeenOnboarding(value === 'true');
        }
      } catch {
        if (mounted) {
          setHasSeenOnboarding(false);
        }
      }
    };

    loadFlag();
    return () => {
      mounted = false;
    };
  }, []);

  const isBootstrapping = !isAuthReady || hasSeenOnboarding == null || !themeHydrated;
  const appReadyForRouting = !isBootstrapping;

  return (
    <View style={styles.appRoot}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={palette.background}
        translucent={false}
      />
      {!isBootstrapping && !hasSeenOnboarding ? (
        <OnboardingScreen onDone={() => setHasSeenOnboarding(true)} />
      ) : !user ? (
        <AuthNavigator />
      ) : requiresEmailVerification ? (
        <VerifyEmailScreen />
      ) : (
        <AppNavigator />
      )}

      {!hasCompletedSplash ? (
        <SplashScreen ready={appReadyForRouting} onFinish={() => {
            markIntroDone();
            setHasCompletedSplash(true);
          }} />
      ) : null}
    </View>
  );
}

function App(): React.JSX.Element {
  useEffect(() => {
    // User preference: hide all warning popups/noise in development runtime.
    LogBox.ignoreAllLogs(true);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
          {/* Themed appAlert/appToast hosts: above Auth, main app and Splash. */}
          <FeedbackHosts />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  appRoot: {
    flex: 1,
    backgroundColor: palette.background,
  },
});
