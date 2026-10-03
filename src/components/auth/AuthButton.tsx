import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  LayoutChangeEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { authTokens } from './authTokens';
import { makeAuthStyles, useAuthTheme } from './authTheme';
import { GoogleGlyph } from './GoogleGlyph';
import { useReduceMotion } from './useReduceMotion';

type Variant = 'primary' | 'google' | 'outline' | 'ghost';

type AuthButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  loadingTitle?: string;
  leftIcon?: ReactNode;
  /** Primary only: one light sweep when the button becomes enabled. */
  sheenOnEnable?: boolean;
  style?: StyleProp<ViewStyle>;
};


const SHEEN_COLORS = [
  'rgba(255,255,255,0)',
  'rgba(255,255,255,0.28)',
  'rgba(255,255,255,0)',
];

/**
 * Auth call-to-action. Same disabled rule as GradientButton
 * (disabled || loading) and onPress is passed straight through.
 * Loading, disabled and press states are native-driver opacity/transform only.
 */
export function AuthButton({
  title,
  variant = 'primary',
  loading,
  loadingTitle,
  leftIcon,
  sheenOnEnable,
  style,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  android_ripple,
  ...rest
}: AuthButtonProps) {
  const isDisabled = !!disabled || !!loading;
  const a = useAuthTheme();
  const styles = useStyles();
  const spinner: Record<Variant, string> = {
    primary: '#FFFFFF',
    google: a.brandSolid,
    outline: a.text,
    ghost: a.textSoft,
  };
  const reduced = useReduceMotion();
  const disabledOpacity = variant === 'primary' ? 0.45 : 0.5;

  const scale = useRef(new Animated.Value(1)).current;
  const fade = useRef(
    new Animated.Value(isDisabled ? disabledOpacity : 1),
  ).current;
  const load = useRef(new Animated.Value(loading ? 1 : 0)).current;
  const sheen = useRef(new Animated.Value(0)).current;
  const prevDisabled = useRef(isDisabled);
  const [width, setWidth] = useState(0);

  const pressRun = useRef<Animated.CompositeAnimation | null>(null);
  const sheenRun = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(
    () => () => {
      pressRun.current?.stop();
      sheenRun.current?.stop();
    },
    [],
  );

  useEffect(() => {
    const fadeAnim = Animated.timing(fade, {
      toValue: isDisabled ? disabledOpacity : 1,
      duration: authTokens.motion.fast,
      useNativeDriver: true,
    });
    fadeAnim.start();

    const becameEnabled = prevDisabled.current && !isDisabled;
    prevDisabled.current = isDisabled;
    if (
      becameEnabled &&
      sheenOnEnable &&
      variant === 'primary' &&
      !reduced &&
      width > 0
    ) {
      sheenRun.current?.stop();
      sheen.setValue(0);
      sheenRun.current = Animated.timing(sheen, {
        toValue: 1,
        duration: 700,
        easing: authTokens.motion.easeOut,
        useNativeDriver: true,
      });
      sheenRun.current.start();
    }
    return () => fadeAnim.stop();
  }, [
    isDisabled,
    disabledOpacity,
    fade,
    sheen,
    sheenOnEnable,
    variant,
    reduced,
    width,
  ]);

  useEffect(() => {
    const anim = Animated.timing(load, {
      toValue: loading ? 1 : 0,
      duration: authTokens.motion.fast,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [loading, load]);

  const pressTo = (toValue: number) => {
    pressRun.current?.stop();
    pressRun.current = Animated.spring(scale, {
      toValue,
      ...authTokens.motion.springPress,
      useNativeDriver: true,
    });
    pressRun.current.start();
  };

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  const labelStyle = [
    styles.label,
    variant === 'google' && styles.googleLabel,
    variant === 'outline' && styles.outlineLabel,
    variant === 'ghost' && styles.ghostLabel,
  ];
  const icon =
    leftIcon ?? (variant === 'google' ? <GoogleGlyph size={22} /> : null);

  const content = (
    <>
      <Animated.View
        style={[
          styles.row,
          {
            opacity: load.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
            transform: [
              {
                translateY: load.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -6],
                }),
              },
            ],
          },
        ]}
      >
        {icon}
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={authTokens.fontCap.button}
          style={labelStyle}
        >
          {title}
        </Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.loadingRow,
          {
            opacity: load,
            transform: [
              {
                scale: load.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              },
            ],
          },
        ]}
      >
        <ActivityIndicator size="small" color={spinner[variant]} />
        {loadingTitle ? (
          <Text
            // The loading row overlays the title row, so it shrinks to fit
            // that height rather than overflowing when text is enlarged.
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={authTokens.fontCap.button}
            style={labelStyle}
          >
            {loadingTitle}
          </Text>
        ) : null}
      </Animated.View>
      {variant === 'primary' && sheenOnEnable && width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sheen,
            {
              width: width * 0.4,
              opacity: sheen.interpolate({
                inputRange: [0, 0.01, 0.99, 1],
                outputRange: [0, 1, 1, 0],
              }),
              transform: [
                {
                  translateX: sheen.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-width, width],
                  }),
                },
                { rotate: '20deg' },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={SHEEN_COLORS}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </>
  );

  return (
    <Animated.View
      // Fade the button as one flattened layer; otherwise Android fades the
      // shadow host, gradient and label rows separately and their overlaps
      // show up as darker rectangles while disabled/loading.
      needsOffscreenAlphaCompositing
      renderToHardwareTextureAndroid
      style={[styles.outer, style, { opacity: fade, transform: [{ scale }] }]}
    >
      {/* Static node carries the shadow; the animated parent only changes opacity/scale. */}
      <View
        style={[
          styles.shadowHost,
          variant === 'primary' && styles.primaryShadow,
          variant === 'google' && styles.googleShadow,
        ]}
      >
        <Pressable
          {...rest}
          disabled={isDisabled}
          onPress={onPress}
          onPressIn={e => {
            pressTo(0.97);
            onPressIn?.(e);
          }}
          onPressOut={e => {
            pressTo(1);
            onPressOut?.(e);
          }}
          onLayout={onLayout}
          android_ripple={
            android_ripple ??
            (variant === 'primary'
              ? { color: 'rgba(255,255,255,0.18)' }
              : undefined)
          }
          accessibilityRole="button"
          accessibilityLabel={loading && loadingTitle ? loadingTitle : title}
          accessibilityState={{ disabled: isDisabled, busy: !!loading }}
          style={[
            styles.base,
            variant === 'google' && styles.google,
            variant === 'outline' && styles.outline,
            variant === 'ghost' && styles.ghost,
          ]}
        >
          {variant === 'primary' ? (
            <LinearGradient
              colors={[...a.ctaGradient]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {content}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const useStyles = makeAuthStyles(a => ({
  outer: {
    width: '100%',
  },
  shadowHost: {
    borderRadius: authTokens.radius.button,
  },
  primaryShadow: {
    // Elevation needs a background on Android to cast a shadow.
    backgroundColor: a.primaryDark,
    ...a.ctaShadow,
  },
  // Light only: lifts the white Google button off the off-white page.
  googleShadow: a.googleShadow
    ? { backgroundColor: a.googleBg, ...a.googleShadow }
    : {},
  base: {
    minHeight: authTokens.size.control,
    borderRadius: authTokens.radius.button,
    overflow: 'hidden',
    width: '100%',
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  google: {
    backgroundColor: a.googleBg,
    borderWidth: 1,
    borderColor: a.googleBorder,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: a.brandBorder,
  },
  ghost: {
    minHeight: authTokens.size.touch,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loadingRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: authTokens.type.button,
    lineHeight: 22,
    fontWeight: '700',
  },
  googleLabel: {
    color: a.googleText,
  },
  outlineLabel: {
    color: a.text,
  },
  ghostLabel: {
    color: a.textSoft,
    fontSize: 15,
    fontWeight: '600',
  },
  sheen: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    left: 0,
  },
}));
