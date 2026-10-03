import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CircleCheck, LogOut, Mail, RefreshCw } from 'lucide-react-native';

import {
  AuthButton,
  AuthHeader,
  AuthLayout,
  ErrorBanner,
  FadeInUp,
  authTokens,
  makeAuthStyles,
  useAuthLayout,
  useAuthTheme,
} from '../../components/auth';
import { useAuth } from '../../context/AuthContext';

type Act = 'verify' | 'resend' | 'logout' | null;

const SENT_MESSAGE = 'Email sent again. It can take a minute to arrive.';

const STEPS = [
  'Open your email app',
  'Tap the link from WellSync to verify your account',
  'Come back here and tap the button below',
];

/** Purely visual "email sent" confirmation; fades out over 200ms when hidden. */
function SentChip({ visible }: { visible: boolean }) {
  const a = useAuthTheme();
  const styles = useStyles();
  const [mounted, setMounted] = useState(visible);
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.setValue(1);
      return;
    }
    const anim = Animated.timing(opacity, {
      toValue: 0,
      duration: 200,
      easing: authTokens.motion.easeOut,
      useNativeDriver: true,
    });
    anim.start(({ finished }) => {
      if (finished) {
        setMounted(false);
      }
    });
    return () => anim.stop();
  }, [visible, opacity]);

  if (!mounted) {
    return null;
  }

  return (
    <Animated.View style={{ opacity }}>
      <FadeInUp distance={6} duration={220}>
        {/* Announced explicitly by the screen; a live region on a fresh view is unreliable. */}
        <View style={styles.sentChip}>
          <CircleCheck size={18} color={a.success} />
          <Text
            maxFontSizeMultiplier={authTokens.fontCap.body}
            style={styles.sentText}
          >
            {SENT_MESSAGE}
          </Text>
        </View>
      </FadeInUp>
    </Animated.View>
  );
}

function StepsCard() {
  const { compact } = useAuthLayout();
  const styles = useStyles();
  return (
    <FadeInUp delay={180}>
      <View
        accessibilityRole="list"
        style={[styles.card, compact && styles.cardCompact]}
      >
        {STEPS.map((step, index) => (
          <View
            key={step}
            style={[styles.stepRow, compact && styles.stepRowCompact]}
          >
            <View style={styles.stepBadge}>
              <Text maxFontSizeMultiplier={1.3} style={styles.stepNum}>
                {index + 1}
              </Text>
            </View>
            <Text
              maxFontSizeMultiplier={authTokens.fontCap.body}
              style={styles.stepText}
            >
              {step}
            </Text>
          </View>
        ))}
        <Text
          maxFontSizeMultiplier={authTokens.fontCap.body}
          style={styles.caption}
        >
          Can&apos;t find it? Check your Spam or Promotions folder.
        </Text>
      </View>
    </FadeInUp>
  );
}

export function VerifyEmailScreen() {
  const {
    user,
    confirmEmailVerified,
    resendVerificationEmail,
    loading,
    error,
    logout,
  } = useAuth();
  const a = useAuthTheme();
  const styles = useStyles();

  // UI-only state: which button started the current load, and resend feedback.
  const [lastAction, setLastAction] = useState<Act>(null);
  const [showSent, setShowSent] = useState(false);
  const prevLoading = useRef(loading);
  const sentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onVerify = () => {
    setLastAction('verify');
    confirmEmailVerified();
  };
  const onResend = () => {
    setLastAction('resend');
    resendVerificationEmail();
  };
  const onLogout = () => {
    setLastAction('logout');
    logout();
  };

  useEffect(() => {
    if (!prevLoading.current && loading) {
      // A new action started: hide any previous "sent" feedback.
      if (sentTimer.current) {
        clearTimeout(sentTimer.current);
        sentTimer.current = null;
      }
      setShowSent(false);
    } else if (prevLoading.current && !loading) {
      if (lastAction === 'resend' && !error) {
        setShowSent(true);
        AccessibilityInfo.announceForAccessibility(SENT_MESSAGE);
        if (sentTimer.current) {
          clearTimeout(sentTimer.current);
        }
        sentTimer.current = setTimeout(() => {
          sentTimer.current = null;
          setShowSent(false);
        }, 4000);
      }
      setLastAction(null);
    }
    prevLoading.current = loading;
  }, [loading, error, lastAction]);

  useEffect(
    () => () => {
      if (sentTimer.current) {
        clearTimeout(sentTimer.current);
      }
    },
    [],
  );

  // Spinner placement only; every button is still disabled by `loading`.
  const verifySpin = loading && (lastAction === 'verify' || lastAction === null);
  const resendSpin = loading && lastAction === 'resend';
  const logoutSpin = loading && lastAction === 'logout';

  const footer = (
    <FadeInUp delay={240} style={styles.actions}>
      <ErrorBanner message={error} />
      <SentChip visible={showSent} />
      <AuthButton
        variant="primary"
        title="I've verified my email"
        loadingTitle="Checking…"
        leftIcon={<CircleCheck size={20} color="#FFFFFF" />}
        loading={verifySpin}
        disabled={loading}
        onPress={onVerify}
      />
      <AuthButton
        variant="outline"
        title="Send the email again"
        loadingTitle="Sending…"
        leftIcon={<RefreshCw size={18} color={a.text} />}
        loading={resendSpin}
        disabled={loading}
        onPress={onResend}
      />
      <AuthButton
        variant="ghost"
        title="Use a different account"
        leftIcon={<LogOut size={18} color={a.textSoft} />}
        loading={logoutSpin}
        disabled={loading}
        onPress={onLogout}
      />
    </FadeInUp>
  );

  // Short windows: actions go right after the hero (no footer) so the main
  // button is in the first viewport; the steps card follows below them.
  const { height } = useWindowDimensions();
  const compact = height < 700;

  return (
    <AuthLayout ambient="verify" footer={compact ? undefined : footer}>
      <View style={compact ? styles.heroCompact : styles.hero}>
        <AuthHeader
          mark="mail"
          markSize="lg"
          ripples
          title="Check your email"
          subtitle="We sent a verification link to"
        >
          <View style={styles.emailPill}>
            <Mail size={16} color={a.brandLight} />
            <Text
              numberOfLines={1}
              ellipsizeMode="middle"
              maxFontSizeMultiplier={authTokens.fontCap.body}
              style={styles.emailPillText}
            >
              {user?.email ?? 'your inbox'}
            </Text>
          </View>
        </AuthHeader>
      </View>
      {compact ? footer : null}
      <StepsCard />
    </AuthLayout>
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
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: authTokens.radius.pill,
    backgroundColor: a.brandTint,
    borderWidth: 1,
    borderColor: a.brandBorder,
    maxWidth: '100%',
  },
  emailPillText: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: a.text,
  },
  card: {
    gap: 14,
    padding: 20,
    borderRadius: authTokens.radius.card,
    backgroundColor: a.card,
    borderWidth: 1,
    borderColor: a.cardBorder,
    ...a.cardShadow,
  },
  cardCompact: {
    padding: 12,
    gap: 10,
  },
  stepRowCompact: {
    gap: 10,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: a.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 14,
    fontWeight: '700',
    color: a.text,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: a.textSoft,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    color: a.textSoft,
  },
  actions: {
    gap: 12,
  },
  sentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: a.successBg,
  },
  sentText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: a.textSoft,
  },
}));
