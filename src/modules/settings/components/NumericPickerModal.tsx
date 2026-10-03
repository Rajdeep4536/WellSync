import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';

import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { GradientButton } from '../../../components/common/GradientButton';
import { ThemedModal } from '../../../components/themed/ThemedModal';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';

type NumericPickerModalProps = {
  visible: boolean;
  title: string;
  subtitle?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  /** Decimals allowed in the display string (0 for integer). */
  decimals?: number;
  onClose: () => void;
  onConfirm: (value: number) => void;
};

/**
 * Small reusable picker modal used by Settings (Step Goal, Target Weight).
 * Supports typing directly OR stepping with +/- buttons. Clamps to [min, max].
 */
export function NumericPickerModal({
  visible,
  title,
  subtitle,
  value,
  min,
  max,
  step,
  unit,
  decimals = 0,
  onClose,
  onConfirm,
}: NumericPickerModalProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
  const [draft, setDraft] = useState<string>('');

  useEffect(() => {
    if (visible) {
      setDraft(value.toFixed(decimals));
    }
  }, [decimals, value, visible]);

  const parsed = useMemo(() => {
    const parsedValue = Number(draft.replace(',', '.'));
    if (!Number.isFinite(parsedValue)) return value;
    return Math.max(min, Math.min(max, parsedValue));
  }, [draft, max, min, value]);

  const adjust = (delta: number) => {
    const next = Math.max(min, Math.min(max, parsed + delta));
    setDraft(next.toFixed(decimals));
  };

  const handleConfirm = () => {
    const rounded = Number(parsed.toFixed(decimals));
    onConfirm(rounded);
    onClose();
  };

  return (
    <ThemedModal
      visible={visible}
      onRequestClose={onClose}
      onBackdropPress={onClose}
      title={title}
      subtitle={subtitle}>
      <View style={styles.stepperRow}>
        <AnimatedPressable
          style={styles.stepButton}
          onPress={() => adjust(-step)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`Decrease by ${step}`}>
          <Minus color={t.text} size={20} />
        </AnimatedPressable>
        <View style={styles.inputWrap}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            keyboardType={decimals > 0 ? 'decimal-pad' : 'number-pad'}
            style={styles.input}
            selectionColor={t.primary}
            cursorColor={t.primary}
            selectTextOnFocus
          />
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <AnimatedPressable
          style={styles.stepButton}
          onPress={() => adjust(step)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`Increase by ${step}`}>
          <Plus color={t.text} size={20} />
        </AnimatedPressable>
      </View>

      <View style={styles.actions}>
        {/* AnimatedPressable wraps the button, so flex lives on a plain View. */}
        <View style={styles.action}>
          <GradientButton title="Cancel" variant="secondary" onPress={onClose} />
        </View>
        <View style={styles.action}>
          <GradientButton title="Save" onPress={handleConfirm} />
        </View>
      </View>
    </ThemedModal>
  );
}

const useStyles = makeStyles(t => ({
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.surface2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
  },
  inputWrap: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
    backgroundColor: t.surface2,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 4,
  },
  input: {
    ...typeScale.title2,
    fontWeight: '800',
    color: t.text,
    textAlign: 'center',
    minWidth: 80,
    paddingVertical: 10,
  },
  unit: {
    ...typeScale.footnote,
    fontWeight: '600',
    color: t.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  action: {
    flex: 1,
  },
}));
