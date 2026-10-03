import { Footprints, Scale } from 'lucide-react-native';
import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';

import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { useAuth } from '../../../context/AuthContext';
import { savePreferences } from '../../../services/preferencesService';
import { useHealthStore } from '../../../store/useHealthStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import {
  clampStepLength,
  DEFAULT_STEP_LENGTH_M,
  MAX_STEP_LENGTH_M,
  MIN_STEP_LENGTH_M,
} from '../../../utils/health';
import { NumericPickerModal } from '../components/NumericPickerModal';

type PickerKey = 'targetWeight' | 'stepLength' | null;

export function MoreSettingsScreen() {
  const { t } = useAppTheme();
  const navigation = useNavigation();
  const { user } = useAuth();
  const preferences = useHealthStore(state => state.preferences);
  const setPreferences = useHealthStore(state => state.setPreferences);
  const [picker, setPicker] = useState<PickerKey>(null);
  const stepLength = preferences.stepLengthM ?? DEFAULT_STEP_LENGTH_M;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="More"
          subtitle="Fine-tune the numbers behind your stats."
          onBack={() => navigation.goBack()}
        />

        <ThemedSection
          title="Body & activity"
          index={1}
          footer="Step length turns your step count into walking distance. Tip: measure 10 steps and divide by 10, or ≈ 0.415 × your height.">
          <ThemedListRow
            label="Target weight"
            sublabel="Shown on the Home weight card"
            Icon={Scale}
            iconColor={t.cyan}
            value={`${preferences.targetWeight} kg`}
            onPress={() => setPicker('targetWeight')}
          />
          <ThemedListRow
            label="Step length"
            sublabel="Length of one step · default 0.70 m"
            Icon={Footprints}
            iconColor={t.accent}
            value={`${stepLength.toFixed(2)} m`}
            onPress={() => setPicker('stepLength')}
          />
        </ThemedSection>
      </ThemedScreen>

      <NumericPickerModal
        visible={picker === 'targetWeight'}
        title="Target weight"
        subtitle="Your goal body weight used on the Home weight card."
        value={preferences.targetWeight}
        min={30}
        max={200}
        step={0.5}
        unit="kg"
        decimals={1}
        onClose={() => setPicker(null)}
        onConfirm={nextValue => {
          setPreferences({ targetWeight: nextValue });
          if (user?.uid) {
            savePreferences(user.uid, { targetWeight: nextValue }).catch(() => {});
          }
        }}
      />

      <NumericPickerModal
        visible={picker === 'stepLength'}
        title="Step length"
        subtitle="Tip: measure 10 steps and divide by 10, or ≈ 0.415 × your height."
        value={stepLength}
        min={MIN_STEP_LENGTH_M}
        max={MAX_STEP_LENGTH_M}
        step={0.01}
        unit="m"
        decimals={2}
        onClose={() => setPicker(null)}
        onConfirm={nextValue => {
          const stepLengthM = clampStepLength(nextValue);
          setPreferences({ stepLengthM });
          if (user?.uid) {
            savePreferences(user.uid, { stepLengthM }).catch(() => {});
          }
        }}
      />
    </>
  );
}
