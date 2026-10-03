import {
  CircleAlert,
  CircleCheck,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { withAlpha } from '../activity/ringMath';
import { useReduceMotion } from '../auth/useReduceMotion';
import { useAppTheme } from '../../theme/ThemeProvider';
import { makeStyles } from '../../theme/makeStyles';
import { radii, typeScale } from '../../theme/tokens';
import {
  dismissToast,
  getCurrentToast,
  registerToastHost,
  subscribeToasts,
  type ToastRequest,
  type ToastVariant,
} from '../../utils/feedback';

const VARIANT_ICON: Record<ToastVariant, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
  info: Info,
};

const HIDDEN_Y = -140;
const SWIPE_DISMISS_DY = -24;

/**
 * Renders the toasts queued by `appToast` (src/utils/feedback.ts) as a pill
 * that slides in below the status bar. Mount once near the root, inside
 * ThemeProvider and SafeAreaProvider. It is a plain overlay view (not a
 * Modal) so it never blocks touches on the screen underneath.
 */
export function ToastHost() {
  const current = useSyncExternalStore(subscribeToasts, getCurrentToast, getCurrentToast);

  useLayoutEffect(() => registerToastHost(), []);

  if (!current) {
    return null;
  }
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <ToastPill key={current.id} toast={current} />
    </View>
  );
}

function ToastPill({ toast }: { toast: ToastRequest }) {
  const styles = useStyles();
  const { t, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : HIDDEN_Y)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  const hide = useCallback(() => {
    if (closingRef.current) {
      return;
    }
    closingRef.current = true;
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: reduceMotion ? 0 : HIDDEN_Y,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(() => dismissToast(toast.id));
  }, [opacity, reduceMotion, toast.id, translateY]);

  const hideRef = useRef(hide);
  hideRef.current = hide;

  useEffect(() => {
    if (reduceMotion) {
      Animated.timing(opacity, { toValue: 1, duration: 120, useNativeDriver: true }).start();
    } else {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          damping: 18,
          stiffness: 220,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
    }
    AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => hideRef.current(), toast.duration);
    return () => clearTimeout(timer);
    // Run once per toast (the component is keyed by toast id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) =>
          Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => {
          // Follow upward drags; resist downward ones.
          translateY.setValue(g.dy < 0 ? g.dy : g.dy * 0.2);
        },
        onPanResponderRelease: (_e, g) => {
          if (g.dy < SWIPE_DISMISS_DY || g.vy < -0.35) {
            hideRef.current();
            return;
          }
          Animated.spring(translateY, {
            toValue: 0,
            damping: 18,
            stiffness: 260,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [translateY],
  );

  const accent = toastAccent(toast.variant, t, isDark);
  const Icon = VARIANT_ICON[toast.variant];

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.wrap,
        { top: insets.top + 8, opacity, transform: [{ translateY }] },
      ]}>
      <Pressable
        onPress={() => hide()}
        accessibilityRole="button"
        accessibilityLabel={toast.message}
        accessibilityHint="Dismisses the notification"
        accessibilityLiveRegion="polite"
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
        <View style={[styles.iconWrap, { backgroundColor: withAlpha(accent, isDark ? 0.2 : 0.13) }]}>
          <Icon size={17} color={accent} strokeWidth={2.4} />
        </View>
        <Text style={styles.message} numberOfLines={3}>
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function toastAccent(
  variant: ToastVariant,
  t: ReturnType<typeof useAppTheme>['t'],
  isDark: boolean,
): string {
  switch (variant) {
    case 'success':
      return t.success;
    case 'warning':
      return t.warning;
    case 'error':
      return isDark ? '#FF453A' : '#D92D20';
    case 'info':
    default:
      return isDark ? '#5AC8FA' : '#007AFF';
  }
}

const useStyles = makeStyles(t => ({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 480,
    minHeight: 48,
    paddingLeft: 8,
    paddingRight: 18,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    backgroundColor: t.surfaceElevated,
    ...t.heroShadow,
    ...(t.scheme === 'dark'
      ? { shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }
      : null),
  },
  pressed: {
    opacity: 0.9,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    ...typeScale.callout,
    color: t.text,
    flexShrink: 1,
  },
}));
