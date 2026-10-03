import React, {
  forwardRef,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import {
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  Lock,
  type LucideIcon,
} from 'lucide-react-native';

import { authTokens } from './authTokens';
import { makeAuthStyles, useAuthTheme } from './authTheme';
import { FadeInUp } from './FadeInUp';
import { useReduceMotion } from './useReduceMotion';

export type AuthInputProps = TextInputProps & {
  label: string;
  icon?: LucideIcon;
  helperText?: string;
  errorText?: string;
  status?: 'default' | 'warning' | 'success';
  statusText?: string;
  rightSlot?: ReactNode;
  /** Changing this to a new truthy value plays a shake. */
  shakeKey?: unknown;
  containerStyle?: StyleProp<ViewStyle>;
};

const SHAKE_STEP_MS = 45;

/**
 * Labelled text field with a native-driver focus ring, icon cross-fade and an
 * animated message line. Message precedence: errorText > statusText > helperText.
 * Purely presentational: it never decides whether a form can submit.
 */
export const AuthInput = forwardRef<TextInput, AuthInputProps>(
  function AuthInput(
    {
      label,
      icon: Icon,
      helperText,
      errorText,
      status = 'default',
      statusText,
      rightSlot,
      shakeKey,
      containerStyle,
      style,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) {
    const reduced = useReduceMotion();
    const a = useAuthTheme();
    const styles = useStyles();
    const labelId = `${useId()}-label`;
    const focusAnim = useRef(new Animated.Value(0)).current;
    const shake = useRef(new Animated.Value(0)).current;
    const prevError = useRef(errorText);
    const prevShakeKey = useRef(shakeKey);
    const focusRun = useRef<Animated.CompositeAnimation | null>(null);
    const shakeRun = useRef<Animated.CompositeAnimation | null>(null);

    useEffect(
      () => () => {
        focusRun.current?.stop();
        shakeRun.current?.stop();
      },
      [],
    );

    const animateFocus = (toValue: number) => {
      focusRun.current?.stop();
      focusRun.current = Animated.timing(focusAnim, {
        toValue,
        duration: authTokens.motion.fast,
        easing: authTokens.motion.easeOut,
        useNativeDriver: true,
      });
      focusRun.current.start();
    };

    const runShake = () => {
      if (reduced) {
        return;
      }
      shakeRun.current?.stop();
      shake.setValue(0);
      shakeRun.current = Animated.sequence(
        [-6, 6, -4, 4, 0].map(toValue =>
          Animated.timing(shake, {
            toValue,
            duration: SHAKE_STEP_MS,
            useNativeDriver: true,
          }),
        ),
      );
      shakeRun.current.start();
    };

    useEffect(() => {
      if (!prevError.current && errorText) {
        runShake();
      }
      prevError.current = errorText;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errorText]);

    useEffect(() => {
      if (shakeKey && shakeKey !== prevShakeKey.current) {
        runShake();
      }
      prevShakeKey.current = shakeKey;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shakeKey]);

    const hasError = !!errorText;
    const statusMessage =
      status !== 'default' && statusText ? statusText : undefined;
    const message = errorText || statusMessage || helperText;
    const kind: 'error' | 'warning' | 'success' | 'helper' = hasError
      ? 'error'
      : statusMessage
      ? (status as 'warning' | 'success')
      : 'helper';
    const messageColor =
      kind === 'error'
        ? a.errorText
        : kind === 'warning'
        ? a.warning
        : kind === 'success'
        ? a.success
        : a.textSoft;
    const MessageIcon =
      kind === 'success' ? CircleCheck : kind === 'helper' ? null : CircleAlert;

    const inverseFocus = focusAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0],
    });

    return (
      <View style={[styles.wrapper, containerStyle]}>
        <Text
          nativeID={labelId}
          maxFontSizeMultiplier={1.4}
          style={styles.label}
        >
          {label}
        </Text>
        <Animated.View
          style={[
            styles.shell,
            {
              borderColor: hasError
                ? a.errorBorder
                : a.fieldBorder,
            },
            rightSlot ? styles.shellWithSlot : undefined,
            { transform: [{ translateX: shake }] },
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.ring,
              {
                borderColor: hasError
                  ? a.errorRing
                  : a.focusRing,
                opacity: focusAnim,
              },
            ]}
          />
          {!hasError ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.focusBorder, { opacity: focusAnim }]}
            />
          ) : null}
          {Icon ? (
            <View style={styles.iconBox} pointerEvents="none">
              <Animated.View
                style={[styles.iconLayer, { opacity: inverseFocus }]}
              >
                <Icon size={20} color={a.iconMuted} />
              </Animated.View>
              <Animated.View style={[styles.iconLayer, { opacity: focusAnim }]}>
                <Icon
                  size={20}
                  color={hasError ? a.error : a.focus}
                />
              </Animated.View>
            </View>
          ) : null}
          <TextInput
            ref={ref}
            {...props}
            // The invalid state is read as soon as the field gets focus.
            accessibilityLabel={hasError ? `${label}, ${errorText}` : label}
            accessibilityLabelledBy={labelId}
            accessibilityHint={errorText || statusMessage || helperText}
            placeholderTextColor={a.placeholder}
            selectionColor={a.focus}
            cursorColor={a.focus}
            underlineColorAndroid="transparent"
            maxFontSizeMultiplier={authTokens.fontCap.input}
            onFocus={e => {
              animateFocus(1);
              onFocus?.(e);
            }}
            onBlur={e => {
              animateFocus(0);
              onBlur?.(e);
            }}
            style={[styles.input, style]}
          />
          {rightSlot}
        </Animated.View>
        <View style={styles.messageLine}>
          {message ? (
            // Keyed on kind only: text-only updates (e.g. a character count)
            // must not replay the entrance on every keystroke.
            <FadeInUp
              key={kind}
              distance={4}
              duration={160}
              style={styles.messageRow}
            >
              {MessageIcon ? (
                <MessageIcon size={14} color={messageColor} />
              ) : null}
              <Text
                accessibilityLiveRegion={
                  kind === 'error' || kind === 'warning' ? 'polite' : undefined
                }
                maxFontSizeMultiplier={authTokens.fontCap.body}
                style={[styles.message, { color: messageColor }]}
              >
                {message}
              </Text>
            </FadeInUp>
          ) : null}
        </View>
      </View>
    );
  },
);

export type PasswordInputProps = Omit<
  AuthInputProps,
  'secureTextEntry' | 'rightSlot'
>;

/** AuthInput with a lock icon and a show/hide toggle. */
export const PasswordInput = forwardRef<TextInput, PasswordInputProps>(
  function PasswordInput({ icon = Lock, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const a = useAuthTheme();
    const styles = useStyles();
    const eye = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const anim = Animated.timing(eye, {
        toValue: visible ? 1 : 0,
        duration: 140,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }, [visible, eye]);

    const toggle = (
      <Pressable
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        onPress={() => setVisible(v => !v)}
        style={styles.eyeButton}
      >
        <Animated.View
          style={[
            styles.eyeLayer,
            {
              opacity: eye.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0],
              }),
            },
          ]}
        >
          <Eye size={22} color={a.textSoft} />
        </Animated.View>
        <Animated.View style={[styles.eyeLayer, { opacity: eye }]}>
          <EyeOff size={22} color={a.textSoft} />
        </Animated.View>
      </Pressable>
    );

    return (
      <AuthInput
        ref={ref}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        icon={icon}
        secureTextEntry={!visible}
        rightSlot={toggle}
      />
    );
  },
);

const useStyles = makeAuthStyles(a => ({
  wrapper: {
    gap: 8,
  },
  label: {
    fontSize: authTokens.type.label,
    lineHeight: 20,
    fontWeight: '600',
    color: a.textSoft,
  },
  shell: {
    minHeight: authTokens.size.control,
    borderRadius: authTokens.radius.field,
    backgroundColor: a.field,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 16,
    gap: 12,
  },
  shellWithSlot: {
    paddingRight: 4,
  },
  focusBorder: {
    position: 'absolute',
    top: -1.5,
    left: -1.5,
    right: -1.5,
    bottom: -1.5,
    borderRadius: authTokens.radius.field,
    borderWidth: 1.5,
    borderColor: a.focus,
  },
  ring: {
    position: 'absolute',
    top: -4.5,
    left: -4.5,
    right: -4.5,
    bottom: -4.5,
    borderRadius: 20,
    borderWidth: 3,
  },
  iconBox: {
    width: 20,
    height: 20,
  },
  iconLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  input: {
    flex: 1,
    fontSize: authTokens.type.input,
    color: a.text,
    paddingVertical: 14,
    // Undefined family stops Android resetting the font when secureTextEntry toggles.
    fontFamily: undefined,
  },
  messageLine: {
    minHeight: 18,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  message: {
    flexShrink: 1,
    fontSize: authTokens.type.caption,
    lineHeight: 18,
  },
  eyeButton: {
    width: authTokens.size.touch,
    height: authTokens.size.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeLayer: {
    position: 'absolute',
  },
}));
