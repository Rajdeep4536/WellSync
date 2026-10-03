import type { LucideIcon } from 'lucide-react-native';
import React, { PropsWithChildren, useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { useReduceMotion } from '../auth/useReduceMotion';
import { makeStyles } from '../../theme/makeStyles';
import { radii, typeScale, type GradientPair } from '../../theme/tokens';
import { IconChip } from './IconChip';

type ThemedModalProps = PropsWithChildren<{
  visible: boolean;
  /** Android back / iOS dismiss gesture. */
  onRequestClose: () => void;
  /** Backdrop tap. Omit to make the backdrop inert. */
  onBackdropPress?: () => void;
  title?: string;
  subtitle?: string;
  /** Optional gradient badge above the title. */
  Icon?: LucideIcon;
  iconColors?: GradientPair;
  style?: StyleProp<ViewStyle>;
}>;

/**
 * Centered dialog card (Home's tracking-prompt look): fade backdrop with a
 * spring scale-in card. Content (inputs, buttons) goes in children.
 */
export function ThemedModal({
  visible,
  onRequestClose,
  onBackdropPress,
  title,
  subtitle,
  Icon,
  iconColors,
  style,
  children,
}: ThemedModalProps) {
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible || reduceMotion) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.94);
    Animated.spring(scale, {
      toValue: 1,
      damping: 16,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, scale, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      // Dim the status bar strip too, so the overlay reads as one sheet.
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onRequestClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onBackdropPress}
            disabled={!onBackdropPress}
            accessibilityLabel={onBackdropPress ? 'Close' : undefined}
          />
          <Animated.View style={[styles.card, { transform: [{ scale }] }, style]}>
            {Icon ? <IconChip Icon={Icon} variant="gradient" colors={iconColors} size={44} radius={14} /> : null}
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            {children}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles(t => ({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: t.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    backgroundColor: t.surfaceElevated,
    padding: 22,
    gap: 14,
    ...t.heroShadow,
  },
  title: {
    ...typeScale.title2,
    color: t.text,
  },
  subtitle: {
    ...typeScale.body,
    color: t.textSecondary,
  },
}));
