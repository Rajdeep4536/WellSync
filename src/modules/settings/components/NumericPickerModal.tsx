import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Minus, Plus } from 'lucide-react-native';

import { theme } from '../../../theme';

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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

          <View style={styles.stepperRow}>
            <Pressable
              style={styles.stepButton}
              onPress={() => adjust(-step)}
              hitSlop={12}>
              <Minus color={theme.palette.text} size={18} />
            </Pressable>
            <View style={styles.inputWrap}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                keyboardType={decimals > 0 ? 'decimal-pad' : 'number-pad'}
                style={styles.input}
                selectTextOnFocus
              />
              <Text style={styles.unit}>{unit}</Text>
            </View>
            <Pressable
              style={styles.stepButton}
              onPress={() => adjust(step)}
              hitSlop={12}>
              <Plus color={theme.palette.text} size={18} />
            </Pressable>
          </View>

          <View style={styles.actions}>
            <Pressable style={[styles.action, styles.actionSecondary]} onPress={onClose}>
              <Text style={styles.actionSecondaryText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.action, styles.actionPrimary]} onPress={handleConfirm}>
              <Text style={styles.actionPrimaryText}>Save</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: 18,
    gap: 14,
  },
  title: {
    color: theme.palette.text,
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.palette.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: -8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },
  inputWrap: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 4,
  },
  input: {
    color: theme.palette.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    minWidth: 80,
    paddingVertical: 0,
  },
  unit: {
    color: theme.palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  action: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 92,
  },
  actionSecondary: {
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },
  actionPrimary: {
    backgroundColor: theme.palette.primary,
  },
  actionSecondaryText: {
    color: theme.palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  actionPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
