import {
  CircleCheck,
  CircleHelp,
  CircleX,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import React, { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { useReduceMotion } from '../auth/useReduceMotion';
import { IconChip } from '../themed/IconChip';
import { useAppTheme } from '../../theme/ThemeProvider';
import { makeStyles } from '../../theme/makeStyles';
import { radii, typeScale, type GradientPair } from '../../theme/tokens';
import {
  getCurrentDialog,
  pressDialogButton,
  registerDialogHost,
  requestDialogBack,
  requestDialogBackdrop,
  subscribeDialogs,
  type DialogButton,
  type DialogRequest,
  type DialogVariant,
} from '../../utils/feedback';

const VARIANT_ICON: Record<DialogVariant, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  info: Info,
  confirm: CircleHelp,
};

export const dialogVariantColors = (
  variant: DialogVariant,
  isDark: boolean,
): GradientPair => {
  switch (variant) {
    case 'success':
      return isDark ? ['#34D27B', '#1E9E57'] : ['#2BC06C', '#168A49'];
    case 'warning':
      return isDark ? ['#FFC043', '#FF8A3D'] : ['#FFB020', '#F07A12'];
    case 'error':
      return isDark ? ['#FF5A5F', '#E0261B'] : ['#F94144', '#D31B00'];
    case 'confirm':
      return isDark ? ['#C77DFF', '#8B4DEB'] : ['#A66CFF', '#7B3FE4'];
    case 'info':
    default:
      return isDark ? ['#5AC8FA', '#0A84FF'] : ['#38B6FF', '#007AFF'];
  }
};

/**
 * Renders the dialogs queued by `appAlert` (src/utils/feedback.ts). Mount
 * once near the root, inside ThemeProvider. Uses its own transparent RN
 * Modal so it stacks above any screen Modal (ThemedModal, pickers) that is
 * open when the alert fires.
 */
export function DialogHost() {
  const current = useSyncExternalStore(subscribeDialogs, getCurrentDialog, getCurrentDialog);
  // Keep the last dialog's content while the Modal fades out.
  const lastRef = useRef<DialogRequest | null>(null);
  if (current) {
    lastRef.current = current;
  }
  const dialog = current ?? lastRef.current;

  // Layout effect: registered before any passive effect can call appAlert.
  useLayoutEffect(() => registerDialogHost(), []);

  return (
    <Modal
      visible={current != null}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (current) {
          requestDialogBack(current.id);
        }
      }}>
      {dialog ? <DialogCard dialog={dialog} active={current != null} /> : null}
    </Modal>
  );
}

function DialogCard({ dialog, active }: { dialog: DialogRequest; active: boolean }) {
  const styles = useStyles();
  const { isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const titleRef = useRef<Text>(null);

  useEffect(() => {
    if (!active) {
      return;
    }
    if (reduceMotion) {
      scale.setValue(1);
      opacity.setValue(1);
    } else {
      scale.setValue(0.9);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          damping: 16,
          stiffness: 230,
          mass: 0.9,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start();
    }
    // Move screen-reader focus to the title so the dialog is announced.
    const focusTimer = setTimeout(() => {
      if (titleRef.current) {
        AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
      }
    }, 250);
    return () => clearTimeout(focusTimer);
  }, [active, dialog.id, opacity, reduceMotion, scale]);

  const stacked = dialog.buttons.length > 2;
  const primaryIndex = findPrimaryIndex(dialog.buttons);

  return (
    <View style={styles.backdrop}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => requestDialogBackdrop(dialog.id)}
        disabled={!dialog.cancelable}
        accessible={dialog.cancelable}
        accessibilityRole={dialog.cancelable ? 'button' : undefined}
        accessibilityLabel={dialog.cancelable ? 'Dismiss dialog' : undefined}
        importantForAccessibility={dialog.cancelable ? 'auto' : 'no-hide-descendants'}
      />
      <Animated.View
        style={[styles.card, { opacity, transform: [{ scale }] }]}
        accessibilityViewIsModal
        accessibilityRole="alert">
        <IconChip
          Icon={VARIANT_ICON[dialog.variant]}
          variant="gradient"
          colors={dialogVariantColors(dialog.variant, isDark)}
          size={48}
          radius={16}
        />
        <Text ref={titleRef} style={styles.title} accessibilityRole="header">
          {dialog.title}
        </Text>
        {dialog.message ? (
          <ScrollView
            style={styles.messageScroll}
            contentContainerStyle={styles.messageContent}
            bounces={false}>
            <Text style={styles.message}>{dialog.message}</Text>
          </ScrollView>
        ) : null}
        <View style={[styles.buttons, stacked ? styles.buttonsStacked : styles.buttonsRow]}>
          {orderForLayout(dialog.buttons, stacked).map(({ button, index }) => (
            <DialogActionButton
              key={`${dialog.id}-${index}`}
              button={button}
              primary={index === primaryIndex}
              stretch={!stacked}
              onPress={() => pressDialogButton(dialog.id, index)}
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

/**
 * Visual order only (indices keep pointing at the caller's buttons). In the
 * stacked layout the primary action sits nearest the message and the cancel
 * button goes last, matching the platform convention for vertical actions.
 */
function orderForLayout(
  buttons: DialogButton[],
  stacked: boolean,
): Array<{ button: DialogButton; index: number }> {
  const indexed = buttons.map((button, index) => ({ button, index }));
  if (!stacked) {
    return indexed;
  }
  const actions = indexed.filter(b => b.button.style !== 'cancel').reverse();
  const cancels = indexed.filter(b => b.button.style === 'cancel');
  return [...actions, ...cancels];
}

/** The last non-cancel button is the filled call to action. */
function findPrimaryIndex(buttons: DialogButton[]): number {
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    if (buttons[i]?.style !== 'cancel') {
      return i;
    }
  }
  return -1;
}

function DialogActionButton({
  button,
  primary,
  stretch,
  onPress,
}: {
  button: DialogButton;
  primary: boolean;
  stretch: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { t, isDark } = useAppTheme();
  const destructive = button.style === 'destructive';
  const cancel = button.style === 'cancel';
  const danger = isDark ? '#FF453A' : '#D92D20';

  let labelColor = t.text;
  if (destructive) {
    labelColor = primary ? '#FFFFFF' : danger;
  } else if (primary) {
    labelColor = t.onAccent;
  } else if (cancel) {
    labelColor = t.textSecondary;
  }

  const label = (
    <Text style={[styles.buttonLabel, { color: labelColor }]} numberOfLines={2}>
      {button.text}
    </Text>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={button.text}
      android_ripple={{ color: primary ? 'rgba(255,255,255,0.22)' : t.separator, borderless: false }}
      style={({ pressed }) => [
        styles.button,
        stretch && styles.buttonStretch,
        !primary && (cancel ? styles.buttonCancel : styles.buttonTonal),
        destructive && primary && { backgroundColor: danger },
        pressed && styles.buttonPressed,
      ]}>
      {primary && !destructive ? (
        <LinearGradient
          colors={t.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.buttonFill}>
          {label}
        </LinearGradient>
      ) : (
        <View style={styles.buttonFill}>{label}</View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles(t => ({
  backdrop: {
    flex: 1,
    backgroundColor: t.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    backgroundColor: t.surfaceElevated,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    alignItems: 'center',
    ...t.heroShadow,
  },
  title: {
    ...typeScale.title2,
    color: t.text,
    textAlign: 'center',
    marginTop: 14,
  },
  messageScroll: {
    marginTop: 8,
    flexGrow: 0,
    alignSelf: 'stretch',
  },
  messageContent: {
    alignItems: 'center',
  },
  message: {
    ...typeScale.body,
    color: t.textSecondary,
    textAlign: 'center',
  },
  buttons: {
    alignSelf: 'stretch',
    marginTop: 22,
    gap: 10,
  },
  buttonsRow: {
    flexDirection: 'row',
  },
  buttonsStacked: {
    flexDirection: 'column',
  },
  button: {
    minHeight: 48,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  buttonStretch: {
    flex: 1,
  },
  buttonTonal: {
    // Dark surface2 is darker than the card (reads recessed); lift it instead.
    backgroundColor: t.scheme === 'dark' ? 'rgba(255,255,255,0.08)' : t.surface2,
  },
  buttonCancel: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    // Dark separator is nearly the card colour; use a visible hairline there.
    borderColor: t.scheme === 'dark' ? 'rgba(255,255,255,0.16)' : t.separator,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonFill: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  buttonLabel: {
    ...typeScale.headline,
    textAlign: 'center',
  },
}));
