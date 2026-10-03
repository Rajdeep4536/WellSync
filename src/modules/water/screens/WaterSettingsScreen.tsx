import { NativeStackScreenProps } from '@react-navigation/native-stack';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { BellRing, Check, CupSoda, Moon, Sunrise, Target, Timer } from 'lucide-react-native';
import React, { useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';

import { withAlpha } from '../../../components/activity/ringMath';
import { GradientButton } from '../../../components/common/GradientButton';
import { useEntrance } from '../../../components/themed/useEntrance';
import { useReduceMotion } from '../../../components/auth/useReduceMotion';
import { ThemedChip } from '../../../components/themed/ThemedChip';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedModal } from '../../../components/themed/ThemedModal';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { ThemedSwitch } from '../../../components/themed/ThemedSwitch';
import { DisclosureValue, RevealPanel } from '../../../components/water/WaterDisclosure';
import { useWaterReminder } from '../../../hooks/useWaterReminder';
import { WaterStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { radii, typeScale } from '../../../theme/tokens';
import { appAlert, appToast } from '../../../utils/feedback';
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
  const { t, isDark } = useAppTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const saveEntrance = useEntrance(3, reduceMotion);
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
        appToast('Water reminder disabled', { variant: 'success' });
        return;
      }
      if (result.scheduledCount > 0) {
        appToast(`Reminder set every ${intervalLabel}`, { variant: 'success' });
      } else {
        appToast('Reminder saved. Allow notification permission to receive alerts.', {
          variant: 'warning',
        });
      }
    } catch {
      appAlert('Water reminder', 'Unable to save settings right now.', undefined, {
        variant: 'error',
      });
    }
  };

  const waterColor = t.rings.water.colors[0];
  const reminderOff = !reminderSettings.enabled;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="Water Tracker Settings"
          subtitle="Daily goal, cup size and reminders"
          onBack={() => navigation.goBack()}
          index={0}
        />

        <ThemedSection title="General settings" index={1}>
          <View>
            <ThemedListRow
              Icon={CupSoda}
              iconColor={waterColor}
              label="Cup capacity"
              accessibilityLabel={`Cup capacity, ${cupCapacity} millilitres`}
              trailing={
                <DisclosureValue value={`${cupCapacity} ml`} open={openMenu === 'cup'} color={waterColor} />
              }
              onPress={() => toggleMenu('cup')}
            />
            {openMenu === 'cup' ? (
              <RevealPanel>
                {CUP_OPTIONS.map(value => (
                  <ThemedChip
                    key={value}
                    label={`${value} ml`}
                    color={waterColor}
                    selected={value === cupCapacity}
                    onPress={() => {
                      setCupCapacity(value);
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </RevealPanel>
            ) : null}
          </View>
          <View>
            <ThemedListRow
              Icon={Target}
              iconColor={t.rings.active.colors[0]}
              label="Drinking goal"
              accessibilityLabel={`Drinking goal, ${formatNumber(waterGoal)} millilitres`}
              trailing={
                <DisclosureValue
                  value={`${formatNumber(waterGoal)} ml`}
                  open={openMenu === 'goal'}
                  color={waterColor}
                />
              }
              onPress={() => toggleMenu('goal')}
            />
            {openMenu === 'goal' ? (
              <RevealPanel>
                {GOAL_OPTIONS.map(value => (
                  <ThemedChip
                    key={value}
                    label={`${formatNumber(value)} ml`}
                    color={waterColor}
                    selected={value === waterGoal}
                    onPress={() => {
                      setGoals({ waterGoal: value });
                      setOpenMenu(null);
                    }}
                  />
                ))}
              </RevealPanel>
            ) : null}
          </View>
        </ThemedSection>

        <ThemedSection
          title="Reminder settings"
          index={2}
          footer={reminderOff ? 'Turn the reminder on to choose times and interval.' : undefined}>
          <ThemedListRow
            Icon={BellRing}
            iconColor={t.cyan}
            label="Reminder"
            sublabel={reminderOff ? 'Off' : `Every ${intervalLabel}`}
            loading={reminderLoading}
            trailing={
              <ThemedSwitch
                value={reminderSettings.enabled}
                onValueChange={value => setReminderDraft({ enabled: value })}
                accessibilityLabel="Water reminder"
              />
            }
          />
          <ThemedListRow
            Icon={Sunrise}
            iconColor={t.warning}
            label="Start time"
            disabled={reminderOff}
            trailing={<DisclosureValue value={startTimeLabel} open={false} color={waterColor} />}
            onPress={() => setClockTarget('start')}
          />
          <ThemedListRow
            Icon={Moon}
            iconColor={t.purple}
            label="End time"
            disabled={reminderOff}
            trailing={<DisclosureValue value={endTimeLabel} open={false} color={waterColor} />}
            onPress={() => setClockTarget('end')}
          />
          <ThemedListRow
            Icon={Timer}
            iconColor={waterColor}
            label="Interval"
            disabled={reminderOff}
            trailing={
              <DisclosureValue value={intervalLabel} open={showIntervalSheet} color={waterColor} />
            }
            onPress={() => setShowIntervalSheet(true)}
          />
        </ThemedSection>

        <Animated.View style={[styles.saveWrap, saveEntrance]}>
          <GradientButton
            title="Save reminder settings"
            loading={reminderSaving}
            onPress={handleSaveReminder}
            leftSlot={<Check size={18} color={t.onAccent} />}
          />
        </Animated.View>
      </ThemedScreen>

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

      <ThemedModal
        visible={showIntervalSheet}
        onRequestClose={() => setShowIntervalSheet(false)}
        onBackdropPress={() => setShowIntervalSheet(false)}
        Icon={Timer}
        iconColors={t.rings.water.colors}
        title="Select interval"
        subtitle="How often we nudge you to drink between your start and end time.">
        <View style={styles.optionList}>
          {INTERVAL_OPTIONS.map(option => {
            const selected = option.value === reminderSettings.interval;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.option,
                  selected && {
                    backgroundColor: withAlpha(waterColor, isDark ? 0.2 : 0.1),
                    borderColor: withAlpha(waterColor, isDark ? 0.5 : 0.35),
                  },
                  pressed && !selected && styles.optionPressed,
                ]}
                onPress={() => {
                  setReminderDraft({ interval: option.value });
                  setShowIntervalSheet(false);
                }}>
                <Text style={[styles.optionText, selected && styles.optionTextSelected, selected && { color: waterColor }]}>
                  {option.label}
                </Text>
                {selected ? <Check color={waterColor} size={18} /> : null}
              </Pressable>
            );
          })}
        </View>
      </ThemedModal>
    </>
  );
}


const useStyles = makeStyles(t => ({
  saveWrap: {
    marginTop: 4,
  },
  optionList: {
    gap: 8,
  },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: t.surface2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionPressed: {
    backgroundColor: t.surface3,
  },
  optionText: {
    ...typeScale.body,
    fontWeight: '600',
    color: t.text,
  },
  optionTextSelected: {
    fontWeight: '700',
  },
}));
