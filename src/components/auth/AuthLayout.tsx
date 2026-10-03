import { useScreenFocused } from './useScreenFocused';
import React, {
  createContext,
  PropsWithChildren,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';

import { SafeScreen } from '../common/SafeScreen';
import { theme } from '../../theme';
import { AmbientBackground, AmbientVariant } from './AmbientBackground';
import { authTokens } from './authTokens';
import { useAuthTheme } from './authTheme';
import { AuthStatusBar } from './AuthStatusBar';

type AuthLayoutContextValue = {
  /** True on short windows (< 700dp); static, not keyboard-driven. */
  compact: boolean;
};

export const AuthLayoutContext = createContext<AuthLayoutContextValue>({
  compact: false,
});

export function useAuthLayout() {
  return useContext(AuthLayoutContext);
}

type AuthLayoutProps = PropsWithChildren<{
  footer?: ReactNode;
  ambient: AmbientVariant;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** When this becomes a new truthy value (e.g. an error message), scroll to the top. */
  scrollToTopOn?: unknown;
  testID?: string;
}>;

// Android 15+ (API 35) with targetSdk 35+ forces edge-to-edge, so adjustResize no
// longer shrinks the window. KeyboardAvoidingView measures the real overlap
// between its frame and the keyboard, so 'padding' is a no-op if a resize did happen.
const KAV_BEHAVIOR =
  Platform.OS === 'ios' || Number(Platform.Version) >= 35 ? 'padding' : undefined;

/**
 * Screen shell for auth flows: safe area, ambient glow, keyboard-aware scroll
 * and a footer that sits at the bottom on tall screens and scrolls on short ones.
 * Replaces <Screen>, which adds tab-bar padding.
 */
export function AuthLayout({
  children,
  footer,
  ambient,
  scroll = true,
  contentStyle,
  scrollToTopOn,
  testID,
}: AuthLayoutProps) {
  const { width, height } = useWindowDimensions();
  const focused = useScreenFocused();
  const a = useAuthTheme();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (scrollToTopOn) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [scrollToTopOn]);
  const ctx = useMemo(() => ({ compact: height < 700 }), [height]);
  const gutter = width >= 768 ? 24 : authTokens.size.gutter;

  const column = (
    <Pressable
      accessible={false}
      onPress={Keyboard.dismiss}
      style={[styles.column, contentStyle]}
    >
      {children}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Pressable>
  );

  return (
    <AuthLayoutContext.Provider value={ctx}>
      <SafeScreen edges={['top', 'bottom']} style={{ backgroundColor: a.bg }}>
        <AuthStatusBar />
        <View style={styles.fill} testID={testID}>
          <AmbientBackground variant={ambient} paused={!focused} />
          <KeyboardAvoidingView style={styles.fill} behavior={KAV_BEHAVIOR}>
            {scroll ? (
              <ScrollView
                ref={scrollRef}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                overScrollMode="never"
                bounces={false}
                contentContainerStyle={[
                  styles.scrollContent,
                  { paddingHorizontal: gutter },
                ]}
              >
                {column}
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.scrollContent,
                  styles.fill,
                  { paddingHorizontal: gutter },
                ]}
              >
                {column}
              </View>
            )}
          </KeyboardAvoidingView>
        </View>
      </SafeScreen>
    </AuthLayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
  },
  column: {
    width: '100%',
    maxWidth: authTokens.size.contentMaxW,
    alignSelf: 'center',
    flexGrow: 1,
    gap: 16,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 16,
    gap: 12,
    alignItems: 'stretch',
  },
});
