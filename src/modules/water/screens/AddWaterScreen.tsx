import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Droplets } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { GradientButton } from '../../../components/common/GradientButton';
import { InputField } from '../../../components/common/InputField';
import { Screen } from '../../../components/common/Screen';
import { WaterStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';

type Props = NativeStackScreenProps<WaterStackParamList, 'AddWater'>;

const PRESETS = [100, 150, 200, 250, 300, 350, 500, 750];

export function AddWaterScreen({ navigation }: Props) {
  const addWater = useHealthStore(state => state.addWater);
  const [amount, setAmount] = useState('250');
  const parsed = Number(amount);
  const isValid = useMemo(() => Number.isFinite(parsed) && parsed > 0 && parsed <= 5000, [parsed]);

  return (
    <Screen scrollable={false}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Droplets size={24} color={theme.palette.blue} />
        <Text style={styles.heading}>Add Water</Text>
        <Text style={styles.subheading}>
          Pick a preset or enter a custom amount below.
        </Text>
      </View>

      {/* ── Preset Grid ── */}
      <AnimatedCard delay={0} style={styles.card}>
        <Text style={styles.sectionLabel}>QUICK SELECT</Text>
        <View style={styles.presetGrid}>
          {PRESETS.map(value => {
            const selected = amount === String(value);
            return (
              <AnimatedPressable
                key={value}
                style={[styles.presetChip, selected && styles.presetChipActive]}
                onPress={() => setAmount(String(value))}>
                <Text style={[styles.presetText, selected && styles.presetTextActive]}>
                  {value} ml
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>

        {/* ── Custom Input ── */}
        <Text style={[styles.sectionLabel, styles.customLabel]}>OR ENTER CUSTOM</Text>
        <InputField
          label="Amount (ml)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="250"
          helperText="Enter between 1 and 5000 ml"
          errorText={amount.length > 0 && !isValid ? 'Enter a valid amount (1–5000)' : undefined}
        />
      </AnimatedCard>

      {/* ── Actions ── */}
      <View style={styles.actions}>
        <GradientButton
          title={`Save ${isValid ? `${parsed} ml` : ''}`}
          disabled={!isValid}
          onPress={() => {
            addWater(parsed);
            navigation.goBack();
          }}
        />
        <GradientButton
          title="Cancel"
          variant="outline"
          onPress={() => navigation.goBack()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  subheading: {
    color: theme.palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    gap: theme.spacing.md,
  },
  sectionLabel: {
    color: theme.palette.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  customLabel: {
    marginTop: theme.spacing.xs,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  presetChip: {
    minWidth: '22%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  presetChipActive: {
    borderColor: theme.palette.blue,
    backgroundColor: 'rgba(48, 128, 255, 0.12)',
  },
  presetText: {
    color: theme.palette.textSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTextActive: {
    color: theme.palette.blue,
  },
  actions: {
    gap: theme.spacing.sm,
    marginTop: 'auto',
    paddingBottom: theme.spacing.md,
  },
});
