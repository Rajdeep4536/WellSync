import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  Text,
} from 'react-native';
import { CircleAlert, X } from 'lucide-react-native';

import { authTokens } from './authTokens';
import { makeAuthStyles, useAuthTheme } from './authTheme';
import { useReduceMotion } from './useReduceMotion';

type ErrorBannerProps = {
  message: string | null | undefined;
};

/**
 * DISPLAY ONLY: renders `error` from the auth context and never sets or clears it.
 * Dismiss is local and lasts until the message goes null again, which every
 * auth action does when it starts, so a repeated error after a retry shows again.
 */
export function ErrorBanner({ message }: ErrorBannerProps) {
  const reduced = useReduceMotion();
  const a = useAuthTheme();
  const styles = useStyles();
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  // Last shown message, kept so the exit animation can finish before unmount.
  const [shown, setShown] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-8)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const current = useRef<Animated.CompositeAnimation | null>(null);
  const prevVisibleMessage = useRef<string | null>(null);

  const visible = !!message && message !== dismissedFor;

  useEffect(() => {
    if (!message) {
      setDismissedFor(null);
    }
  }, [message]);

  const run = (anim: Animated.CompositeAnimation, onDone?: () => void) => {
    current.current?.stop();
    current.current = anim;
    anim.start(({ finished }) => {
      if (finished) {
        onDone?.();
      }
    });
  };

  useEffect(() => {
    const prev = prevVisibleMessage.current;
    if (visible && message) {
      prevVisibleMessage.current = message;
      if (message === prev) {
        return;
      }
      setShown(message);
      AccessibilityInfo.announceForAccessibility(message);
      if (prev && !reduced) {
        // A different message replaced a visible one: nudge instead of re-entering.
        run(
          Animated.sequence(
            [-8, 8, -6, 6, 0].map(toValue =>
              Animated.timing(shake, {
                toValue,
                duration: 45,
                useNativeDriver: true,
              }),
            ),
          ),
        );
        opacity.setValue(1);
        translateY.setValue(0);
        return;
      }
      opacity.setValue(0);
      translateY.setValue(reduced ? 0 : -8);
      run(
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            easing: authTokens.motion.easeOut,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 200,
            easing: authTokens.motion.easeOut,
            useNativeDriver: true,
          }),
        ]),
      );
      return;
    }
    prevVisibleMessage.current = null;
    if (prev) {
      run(
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        () => setShown(null),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, message]);

  useEffect(() => () => current.current?.stop(), []);

  const onDismiss = () => {
    const target = message ?? null;
    run(
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      () => {
        prevVisibleMessage.current = null;
        setShown(null);
        setDismissedFor(target);
      },
    );
  };

  if (!shown) {
    return null;
  }

  return (
    <Animated.View
      // Announced once via announceForAccessibility above; no live region, so
      // TalkBack does not read the same text twice.
      accessibilityRole="alert"
      style={[
        styles.banner,
        { opacity, transform: [{ translateY }, { translateX: shake }] },
      ]}
    >
      <CircleAlert size={22} color={a.errorText} />
      <Text maxFontSizeMultiplier={authTokens.fontCap.body} style={styles.text}>
        {shown}
      </Text>
      <Pressable
        hitSlop={4}
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss message"
        style={styles.close}
      >
        <X size={18} color={a.textSoft} />
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeAuthStyles(a => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    paddingRight: 6,
    borderRadius: authTokens.radius.banner,
    backgroundColor: a.errorBg,
    borderWidth: 1,
    borderColor: a.errorBorder,
  },
  text: {
    flex: 1,
    fontSize: authTokens.type.body,
    lineHeight: 22,
    color: a.errorTextStrong,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
