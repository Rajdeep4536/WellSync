import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Droplets } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { withAlpha } from '../../../components/activity/ringMath';
import { useReduceMotion } from '../../../components/auth/useReduceMotion';
import { GradientButton } from '../../../components/common/GradientButton';
import { InputField } from '../../../components/common/InputField';
import { AnimatedNumber } from '../../../components/themed/AnimatedNumber';
import { IconChip } from '../../../components/themed/IconChip';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedChip } from '../../../components/themed/ThemedChip';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { useEntrance } from '../../../components/themed/useEntrance';
import { WaterStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { formatNumber } from '../../../utils/format';

type Props = NativeStackScreenProps<WaterStackParamList, 'AddWater'>;

const PRESETS = [100, 150, 200, 250, 300, 350, 500, 750];

export function AddWaterScreen({ navigation }: Props) {
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const actionsEntrance = useEntrance(2, reduceMotion);

  const addWater = useHealthStore(state => state.addWater);
  const [amount, setAmount] = useState('250');
  const parsed = Number(amount);
  const isValid = useMemo(() => Number.isFinite(parsed) && parsed > 0 && parsed <= 5000, [parsed]);

  const waterColors = t.rings.water.colors;
  const waterColor = waterColors[0];

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen scrollable={false} backdrop>
        {/* ── Header ── */}
        <ThemedHeader
          overline="Hydration"
          title="Add Water"
          subtitle="Pick a preset or enter a custom amount below."
          trailing={
            <IconChip Icon={Droplets} variant="gradient" colors={waterColors} size={44} radius={14} />
          }
          index={0}
        />

        {/* ── Preset Grid + Custom Input ── */}
        <ThemedCard index={1}>
          <View
            style={[
              styles.preview,
              {
                backgroundColor: withAlpha(waterColor, isDark ? 0.12 : 0.07),
                borderColor: withAlpha(waterColor, isDark ? 0.26 : 0.16),
              },
            ]}>
            {isValid ? (
              <AnimatedNumber
                value={parsed}
                format={formatNumber}
                style={[styles.previewValue, { color: waterColor }]}
                numberOfLines={1}
              />
            ) : (
              <Text style={[styles.previewValue, styles.previewMuted]}>—</Text>
            )}
            <Text style={styles.previewUnit}>ml</Text>
          </View>

          <Text style={styles.sectionLabel}>QUICK SELECT</Text>
          <View style={styles.presetGrid}>
            {PRESETS.map(value => {
              const selected = amount === String(value);
              return (
                <View key={value} style={styles.presetCell}>
                  <ThemedChip
                    label={`${value} ml`}
                    selected={selected}
                    color={waterColor}
                    onPress={() => setAmount(String(value))}
                    style={styles.presetChip}
                  />
                </View>
              );
            })}
          </View>

          {/* ── Custom Input ── */}
          <Text style={styles.sectionLabel}>OR ENTER CUSTOM</Text>
          <InputField
            label="Amount (ml)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="250"
            helperText="Enter between 1 and 5000 ml"
            errorText={amount.length > 0 && !isValid ? 'Enter a valid amount (1–5000)' : undefined}
          />
        </ThemedCard>

        {/* ── Actions ── */}
        <Animated.View style={[styles.actions, actionsEntrance]}>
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
        </Animated.View>
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  preview: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  previewValue: {
    ...typeScale.largeTitle,
    fontSize: 36,
    lineHeight: 42,
  },
  previewMuted: {
    color: t.textTertiary,
  },
  previewUnit: {
    ...typeScale.headline,
    color: t.textSecondary,
  },
  sectionLabel: {
    ...typeScale.overline,
    color: t.textSecondary,
    marginBottom: -4,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetCell: {
    flexBasis: '22%',
    flexGrow: 1,
  },
  presetChip: {
    minHeight: 44,
    paddingHorizontal: 6,
  },
  actions: {
    gap: 10,
    marginTop: 'auto',
    paddingBottom: 16,
  },
}));
