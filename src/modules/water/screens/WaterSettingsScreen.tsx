import { NativeStackScreenProps } from '@react-navigation/native-stack';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { ChevronDown, ChevronLeft } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  ToastAndroid,
  View,
} from 'react-native';

import { Screen } from '../../../components/common/Screen';
import { useWaterReminder } from '../../../hooks/useWaterReminder';
import { sendTestWaterReminderNotification } from '../../../services/waterReminderService';
import { SettingsCard } from '../components/SettingsCard';
import { WaterStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { formatNumber } from '../../../utils/format';

type Props = NativeStackScreenProps<WaterStackParamList, 'WaterSettings'>;

const INTERVAL_OPTIONS = [
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
] as const;

const GOAL_OPTIONS = [1800, 2000, 2200, 2500, 2800, 3000, 3500];
const CUP_OPTIONS = [200, 250, 300, 350, 400];

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = (index % 2) * 30;
  const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return {
    value,
    label: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
  };
});

const timeStringToDate = (time: string): Date => {
  const [hourRaw, minuteRaw] = time.split(':');
  const date = new Date();
  date.setHours(Number(hourRaw) || 0, Number(minuteRaw) || 0, 0, 0);
  return date;
};

const dateToTimeString = (date: Date): string =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export function WaterSettingsScreen({ navigation }: Props) {
  const waterGoal = useHealthStore(state => state.waterGoal);
  const setGoals = useHealthStore(state => state.setGoals);
  const {
    settings: reminderSettings,
    loading: reminderLoading,
    saving: reminderSaving,
    setDraft: setReminderDraft,
    save: saveReminder,
  } = useWaterReminder();

  const [cupCapacity, setCupCapacity] = useState(300);
  const [openMenu, setOpenMenu] = useState<null | 'cup' | 'goal'>(null);
  const [clockTarget, setClockTarget] = useState<null | 'start' | 'end'>(null);
  const [showIntervalSheet, setShowIntervalSheet] = useState(false);
  const intervalLabel =
    INTERVAL_OPTIONS.find(option => option.value === reminderSettings.interval)?.label ??
    `${reminderSettings.interval} min`;
  const startTimeLabel =
    TIME_OPTIONS.find(option => option.value === reminderSettings.startTime)?.label ??
    reminderSettings.startTime;
  const endTimeLabel =
    TIME_OPTIONS.find(option => option.value === reminderSettings.endTime)?.label ??
    reminderSettings.endTime;

  const showSavedToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
      return;
    }
    Alert.alert('Water tracker', message);
  };

  const toggleMenu = (key: 'cup' | 'goal') =>
    setOpenMenu(previous => (previous === key ? null : key));

  const handleClockChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setClockTarget(null);
    }
    if (event.type !== 'set' || !selectedDate || !clockTarget) {
      return;
    }
    const next = dateToTimeString(selectedDate);
    if (clockTarget === 'start') {
      setReminderDraft({ startTime: next });
      return;
    }
    setReminderDraft({ endTime: next });
  };

  const handleSaveReminder = async () => {
    try {
      const result = await saveReminder();
      if (!reminderSettings.enabled) {
        showSavedToast('Water reminder disabled');
        return;
      }
      showSavedToast(
        result.scheduledCount > 0
          ? `Reminder set every ${intervalLabel}`
          : 'Reminder saved. Allow notification permission to receive alerts.',
      );
      if (result.scheduledCount > 0) {
        await sendTestWaterReminderNotification().catch(() => {});
      }
    } catch {
      Alert.alert('Water reminder', 'Unable to save settings right now.');
    }
  };

  const rightValue = useMemo(
    () => ({ color: '#EF6A3B', fontWeight: '700' as const }),
    [],
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.text} size={22} />
        </Pressable>
        <Text style={styles.heading}>Water Tracker Settings</Text>
      </View>

      <SettingsCard title="General settings" style={styles.card}>
        <Pressable style={styles.row} onPress={() => toggleMenu('cup')}>
          <Text style={styles.rowLabel}>Cup capacity</Text>
          <View style={styles.rowRight}>
            <Text style={[styles.rowValue, rightValue]}>{cupCapacity}ml</Text>
            <ChevronDown color="#EF6A3B" size={16} />
          </View>
        </Pressable>
        {openMenu === 'cup' ? (
          <View style={styles.dropdownMenu}>
            {CUP_OPTIONS.map(value => (
              <Pressable
                key={value}
                style={[styles.dropdownItem, value === cupCapacity && styles.dropdownItemActive]}
                onPress={() => {
                  setCupCapacity(value);
                  setOpenMenu(null);
                }}>
                <Text style={[styles.dropdownText, value === cupCapacity && styles.dropdownTextActive]}>
                  {value} ml
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Pressable style={styles.row} onPress={() => toggleMenu('goal')}>
          <Text style={styles.rowLabel}>Drinking goal</Text>
          <View style={styles.rowRight}>
            <Text style={[styles.rowValue, rightValue]}>{formatNumber(waterGoal)} ml</Text>
            <ChevronDown color="#EF6A3B" size={16} />
          </View>
        </Pressable>
        {openMenu === 'goal' ? (
          <View style={styles.dropdownMenu}>
            {GOAL_OPTIONS.map(value => (
              <Pressable
                key={value}
                style={[styles.dropdownItem, value === waterGoal && styles.dropdownItemActive]}
                onPress={() => {
                  setGoals({ waterGoal: value });
                  setOpenMenu(null);
                }}>
                <Text style={[styles.dropdownText, value === waterGoal && styles.dropdownTextActive]}>
                  {value} ml
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </SettingsCard>

      <SettingsCard title="Reminder settings" style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Reminder</Text>
          {reminderLoading ? (
            <ActivityIndicator size="small" color={theme.palette.primary} />
          ) : (
            <Switch
              value={reminderSettings.enabled}
              onValueChange={value => setReminderDraft({ enabled: value })}
              trackColor={{ false: '#5A4A4A', true: '#6E3B33' }}
              thumbColor="#EF6A3B"
            />
          )}
        </View>
        <Pressable
          style={styles.row}
          onPress={() => setClockTarget('start')}
          disabled={!reminderSettings.enabled}>
          <Text style={styles.rowLabel}>Start time</Text>
          <View style={styles.rowRight}>
            <Text style={[styles.rowValue, rightValue]}>{startTimeLabel}</Text>
            <ChevronDown color="#EF6A3B" size={16} />
          </View>
        </Pressable>
        <Pressable
          style={styles.row}
          onPress={() => setClockTarget('end')}
          disabled={!reminderSettings.enabled}>
          <Text style={styles.rowLabel}>End time</Text>
          <View style={styles.rowRight}>
            <Text style={[styles.rowValue, rightValue]}>{endTimeLabel}</Text>
            <ChevronDown color="#EF6A3B" size={16} />
          </View>
        </Pressable>
        <Pressable
          style={styles.row}
          onPress={() => setShowIntervalSheet(true)}
          disabled={!reminderSettings.enabled}>
          <Text style={styles.rowLabel}>Interval</Text>
          <View style={styles.rowRight}>
            <Text style={[styles.rowValue, rightValue]}>{intervalLabel}</Text>
            <ChevronDown color="#EF6A3B" size={16} />
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.saveButton, (pressed || reminderSaving) && styles.saveButtonPressed]}
          onPress={handleSaveReminder}
          disabled={reminderSaving}>
          {reminderSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save reminder settings</Text>
          )}
        </Pressable>
      </SettingsCard>

      {clockTarget ? (
        <DateTimePicker
          value={
            clockTarget === 'start'
              ? timeStringToDate(reminderSettings.startTime)
              : timeStringToDate(reminderSettings.endTime)
          }
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
          onChange={handleClockChange}
        />
      ) : null}

      <Modal
        visible={showIntervalSheet}
        transparent
        animationType="fade"
        onRequestClose={() => setShowIntervalSheet(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowIntervalSheet(false)}>
          <Pressable style={styles.intervalSheet} onPress={() => {}}>
            <Text style={styles.intervalSheetTitle}>Select interval</Text>
            {INTERVAL_OPTIONS.map(option => {
              const selected = option.value === reminderSettings.interval;
              return (
                <Pressable
                  key={option.value}
                  style={[styles.intervalOption, selected && styles.intervalOptionActive]}
                  onPress={() => {
                    setReminderDraft({ interval: option.value });
                    setShowIntervalSheet(false);
                  }}>
                  <Text style={[styles.intervalOptionText, selected && styles.intervalOptionTextActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    flexShrink: 1,
  },
  card: {
    paddingVertical: 12,
    paddingHorizontal: 0,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  rowLabel: {
    color: theme.palette.text,
    fontSize: 17,
    fontWeight: '700',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  rowValue: {
    color: theme.palette.text,
    fontSize: 16,
  },
  dropdownMenu: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: '#2B2F36',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  dropdownItem: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  dropdownItemActive: {
    backgroundColor: '#3A3F48',
  },
  dropdownText: {
    color: theme.palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  dropdownTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  saveButton: {
    marginTop: 12,
    marginHorizontal: 16,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#0A98C0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonPressed: {
    opacity: 0.88,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  intervalSheet: {
    borderRadius: 14,
    backgroundColor: '#22252B',
    padding: 12,
    gap: 6,
  },
  intervalSheetTitle: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  intervalOption: {
    minHeight: 42,
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  intervalOptionActive: {
    backgroundColor: '#3A3F48',
  },
  intervalOptionText: {
    color: '#F3F4F6',
    fontSize: 16,
    fontWeight: '600',
  },
  intervalOptionTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
