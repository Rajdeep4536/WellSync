import { ChevronLeft, Footprints, Scale } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { Screen } from '../../../components/common/Screen';
import { useAuth } from '../../../context/AuthContext';
import { savePreferences } from '../../../services/preferencesService';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { NumericPickerModal } from '../components/NumericPickerModal';

type PickerKey = 'targetWeight' | 'stepLength' | null;

export function MoreSettingsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const preferences = useHealthStore(state => state.preferences);
  const setPreferences = useHealthStore(state => state.setPreferences);
  const [picker, setPicker] = useState<PickerKey>(null);
  // Step length lives locally only — not yet persisted since we don't use it
  // anywhere downstream. Keeping it editable for UX completeness with the ref.
  const [stepLength, setStepLength] = useState(0.75);

  return (
    <>
      <Screen>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft color={theme.palette.text} size={20} />
          </Pressable>
          <Text style={styles.heading}>More</Text>
        </View>

        <AnimatedCard>
          <Pressable style={styles.row} onPress={() => setPicker('targetWeight')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconChip, { backgroundColor: '#22D3EE22' }]}>
                <Scale color="#22D3EE" size={16} />
              </View>
              <Text style={styles.rowLabel}>Target weight</Text>
            </View>
            <Text style={styles.rowValue}>{preferences.targetWeight} kg</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.row} onPress={() => setPicker('stepLength')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconChip, { backgroundColor: '#F97316' + '22' }]}>
                <Footprints color="#F97316" size={16} />
              </View>
              <Text style={styles.rowLabel}>Step length</Text>
            </View>
            <Text style={styles.rowValue}>{stepLength.toFixed(2)} m</Text>
          </Pressable>
        </AnimatedCard>
      </Screen>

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
        subtitle="Used to estimate walking distance from your step count."
        value={stepLength}
        min={0.4}
        max={1.2}
        step={0.01}
        unit="m"
        decimals={2}
        onClose={() => setPicker(null)}
        onConfirm={setStepLength}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
  },
  heading: { color: theme.palette.text, fontSize: 24, fontWeight: '800' },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { color: theme.palette.text, fontSize: 14, fontWeight: '600' },
  rowValue: { color: theme.palette.primary, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: theme.palette.border, marginVertical: 4 },
});
