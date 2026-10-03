import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  Clock,
  Droplets,
  Flame,
  Footprints,
  Grid,
  Info,
  Moon,
  Scale,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  SunMoon,
  UserCog,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Share, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AnimatedPressable } from '../../../components/common/AnimatedPressable';
import { ProfileCard } from '../../../components/settings/ProfileCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedIconButton } from '../../../components/themed/ThemedIconButton';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedSegmented } from '../../../components/themed/ThemedSegmented';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { ThemedSwitch } from '../../../components/themed/ThemedSwitch';
import { useAuth } from '../../../context/AuthContext';
import { syncSteps } from '../../../services/healthService';
import { savePreferences } from '../../../services/preferencesService';
import {
  cancelDailyReminder,
  scheduleDailyReminder,
} from '../../../services/reminderService';
import { saveGoals } from '../../../services/firestoreService';
import {
  canSendNudges,
  getNudgesEnabled,
  setNudgesEnabled,
} from '../../../services/nudgeService';
import { AppRootStackParamList, TabParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { ThemeMode, useAppTheme } from '../../../theme/ThemeProvider';
import { typeScale } from '../../../theme/tokens';
import { appAlert } from '../../../utils/feedback';
import { NumericPickerModal } from '../components/NumericPickerModal';

type RootNav = NativeStackNavigationProp<AppRootStackParamList>;
// Settings lives in its own tab, so reach WaterSettings through the Water tab's stack.
type WaterNav = BottomTabNavigationProp<TabParamList>;

const TERMS_URL = 'https://vitaltrack-b134e.web.app/terms';
const PRIVACY_URL = 'https://vitaltrack-b134e.web.app/privacy';
const APP_VERSION = '1.5.1106A';

type PickerKey = 'stepGoal' | 'targetWeight' | null;

const APPEARANCE_OPTIONS: {
  value: ThemeMode;
  label: string;
  Icon: typeof Sun;
}[] = [
  { value: 'system', label: 'System', Icon: Smartphone },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

// --- Small presentational pieces -------------------------------------------

/** Accent value + caret used as the trailing control of picker rows. */
function PickerValue({ value }: { value: string }) {
  const { t } = useAppTheme();
  const styles = useStyles();
  return (
    <View style={styles.pickerValue}>
      <Text style={styles.pickerValueText} numberOfLines={1}>
        {value}
      </Text>
      <ChevronDown color={t.primaryText} size={16} />
    </View>
  );
}

// --- Main screen -----------------------------------------------------------

export function SettingsScreen() {
  const navigation = useNavigation<RootNav>();
  const waterNavigation = useNavigation<WaterNav>();
  const { user } = useAuth();
  const stepGoal = useHealthStore(state => state.stepGoal);
  const preferences = useHealthStore(state => state.preferences);
  const setGoals = useHealthStore(state => state.setGoals);
  const setPreferences = useHealthStore(state => state.setPreferences);
  const lastCloudSyncAt = useHealthStore(state => state.lastCloudSyncAt);
  const markCloudSync = useHealthStore(state => state.markCloudSync);

  const [syncLoading, setSyncLoading] = useState(false);
  const [picker, setPicker] = useState<PickerKey>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  // Fun nudges: device-local toggle (AsyncStorage), default on.
  const [nudgesOn, setNudgesOn] = useState(true);
  const [nudgesPermitted, setNudgesPermitted] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([getNudgesEnabled(), canSendNudges()])
      .then(([enabled, permitted]) => {
        if (!mounted) return;
        setNudgesOn(enabled);
        setNudgesPermitted(permitted);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleNudgesToggle = (value: boolean) => {
    setNudgesOn(value);
    setNudgesEnabled(value).catch(() => {});
  };
  // Appearance is device-local (AsyncStorage via ThemeProvider), never synced.
  const { t, mode, scheme, setMode } = useAppTheme();
  const styles = useStyles();
  const appearanceSub =
    mode === 'system'
      ? `Following system · ${scheme === 'dark' ? 'Dark' : 'Light'}`
      : mode === 'light'
        ? 'Always Light'
        : 'Always Dark';

  const lastSyncLabel = useMemo(() => {
    if (!lastCloudSyncAt) return 'Never';
    return dayjs(lastCloudSyncAt).format('MMM D HH:mm');
  }, [lastCloudSyncAt]);

  const reminderLabel = useMemo(() => {
    const [h, m] = preferences.reminderTime.split(':').map(Number);
    const time = dayjs()
      .hour(h || 0)
      .minute(m || 0);
    return time.format('hh:mm A');
  }, [preferences.reminderTime]);

  const handleSync = useCallback(async () => {
    if (!user?.uid || syncLoading) return;
    setSyncLoading(true);
    try {
      const result = await syncSteps(user.uid);
      markCloudSync();
      if (!result.ok) {
        appAlert(
          'Sync',
          result.reason === 'no_permission'
            ? 'Health Connect permission is not granted. Please enable it from system settings.'
            : 'Health Connect is not available on this device.',
          undefined,
          { variant: 'warning' },
        );
        return;
      }
      if (Platform.OS === 'android') {
        appAlert('Synced', `${result.steps.toLocaleString()} steps synced.`, undefined, {
          variant: 'success',
        });
      }
    } finally {
      setSyncLoading(false);
    }
  }, [markCloudSync, syncLoading, user?.uid]);

  const handleStepGoalChange = (next: number) => {
    setGoals({ stepGoal: next });
    if (user?.uid) {
      saveGoals(user.uid, {
        stepGoal: next,
        waterGoal: useHealthStore.getState().waterGoal,
      }).catch(() => {});
    }
  };

  const handleTargetWeightChange = (next: number) => {
    setPreferences({ targetWeight: next });
    if (user?.uid) {
      savePreferences(user.uid, { targetWeight: next }).catch(() => {});
    }
  };

  const handleStreakToggle = (value: boolean) => {
    setPreferences({ showStreak: value });
    if (user?.uid) {
      savePreferences(user.uid, { showStreak: value }).catch(() => {});
    }
  };

  const handleReminderToggle = async (value: boolean) => {
    setPreferences({ reminderEnabled: value });
    if (user?.uid) {
      savePreferences(user.uid, { reminderEnabled: value }).catch(() => {});
    }
    if (value) {
      await scheduleDailyReminder(preferences.reminderTime).catch(() => {});
    } else {
      await cancelDailyReminder().catch(() => {});
    }
  };

  const handleReminderTimeChange = async (
    _event: unknown,
    selectedDate?: Date,
  ) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (!selectedDate) return;
    const hh = String(selectedDate.getHours()).padStart(2, '0');
    const mm = String(selectedDate.getMinutes()).padStart(2, '0');
    const next = `${hh}:${mm}`;
    setPreferences({ reminderTime: next });
    if (user?.uid) {
      savePreferences(user.uid, { reminderTime: next }).catch(() => {});
    }
    if (preferences.reminderEnabled) {
      await scheduleDailyReminder(next).catch(() => {});
    }
  };

  const shareApp = async () => {
    try {
      await Share.share({
        message:
          'Track your steps, water, and daily health habits with WellSync. https://vitaltrack-b134e.web.app',
      });
    } catch {
      appAlert('Share App', 'Unable to open share dialog right now.', undefined, {
        variant: 'error',
      });
    }
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() =>
      appAlert('Link', 'Could not open the link. Please try again later.', undefined, {
        variant: 'error',
      }),
    );
  };

  const avatarLetter = (user?.email ?? user?.name ?? 'G').charAt(0).toUpperCase();

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          overline="Preferences"
          title="Settings"
          index={0}
          trailing={
            <ThemedIconButton
              Icon={AlertTriangle}
              accessibilityLabel="Help and support"
              onPress={() => navigation.navigate('HelpSupport')}
            />
          }
        />

        {/* --- User account card --- */}
        <ProfileCard
          index={1}
          avatarLetter={avatarLetter}
          title={user?.email ?? user?.name ?? 'Not signed in'}
          lastSyncLabel={lastSyncLabel}
          syncLoading={syncLoading}
          onSync={handleSync}
        />

        {/* --- HOT section --- */}
        <ThemedSection title="HOT" index={2}>
          <ThemedListRow
            Icon={Flame}
            iconColor={t.accent}
            label="Streak counter"
            sublabel={'Display your streak days on "Today" page'}
            trailing={
              <ThemedSwitch
                value={preferences.showStreak}
                onValueChange={handleStreakToggle}
                accessibilityLabel="Streak counter"
              />
            }
          />
          <ThemedListRow
            Icon={Grid}
            iconColor={t.purple}
            label="Add Widget"
            showChevron
            onPress={() => navigation.navigate('AddWidget')}
          />
          <ThemedListRow
            Icon={Footprints}
            iconColor={t.rings.steps.colors[0]}
            label="Step Goal"
            accessibilityLabel={`Step goal, ${stepGoal.toLocaleString()}`}
            trailing={<PickerValue value={`${stepGoal.toLocaleString()}`} />}
            onPress={() => setPicker('stepGoal')}
          />
          <ThemedListRow
            Icon={Scale}
            iconColor={t.weightGradient[0]}
            label="Target weight"
            accessibilityLabel={`Target weight, ${preferences.targetWeight} kg`}
            trailing={<PickerValue value={`${preferences.targetWeight} kg`} />}
            onPress={() => setPicker('targetWeight')}
          />
          <ThemedListRow
            Icon={Droplets}
            iconColor={t.rings.water.colors[0]}
            label="Water Tracker Settings"
            showChevron
            onPress={() => waterNavigation.navigate('WaterStack', { screen: 'WaterSettings' })}
          />
          <ThemedListRow
            Icon={SlidersHorizontal}
            iconColor={t.textSecondary}
            label="MORE"
            sublabel="Weight, Step length"
            showChevron
            onPress={() => navigation.navigate('MoreSettings')}
          />
        </ThemedSection>

        {/* --- Appearance section --- */}
        <ThemedSection title="Appearance" index={3} separators={false}>
          <ThemedListRow
            Icon={SunMoon}
            iconColor={t.warning}
            label="Theme"
            sublabel={appearanceSub}
          />
          <View style={styles.appearanceControl}>
            <ThemedSegmented
              options={APPEARANCE_OPTIONS}
              value={mode}
              onChange={setMode}
            />
          </View>
        </ThemedSection>

        {/* --- General section --- */}
        <ThemedSection title="General" index={4}>
          <ThemedListRow
            Icon={Bell}
            iconColor={t.cyan}
            label="Reminder"
            sublabel="Every day"
            trailing={
              <View style={styles.reminderTrailing}>
                <AnimatedPressable
                  onPress={() => setShowTimePicker(true)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Reminder time, ${reminderLabel}`}
                  style={styles.timePill}>
                  <Text style={styles.timePillText}>{reminderLabel}</Text>
                </AnimatedPressable>
                <ThemedSwitch
                  value={preferences.reminderEnabled}
                  onValueChange={value => {
                    handleReminderToggle(value).catch(() => {});
                  }}
                  accessibilityLabel="Daily reminder"
                />
              </View>
            }
          />
          <ThemedListRow
            Icon={Sparkles}
            iconColor={t.purple}
            label="Fun nudges"
            sublabel={
              nudgesPermitted
                ? 'Playful reminders to sip & stroll · max 2/day'
                : 'Turn on app notifications to get nudges'
            }
            trailing={
              <ThemedSwitch
                value={nudgesOn}
                onValueChange={handleNudgesToggle}
                accessibilityLabel="Fun nudges"
              />
            }
          />
          <ThemedListRow
            Icon={Share2}
            iconColor={t.success}
            label="Share with friends"
            showChevron
            onPress={() => {
              shareApp().catch(() => {});
            }}
          />
          <ThemedListRow
            Icon={Info}
            iconColor={t.rings.water.colors[0]}
            label="Terms of Use"
            showChevron
            onPress={() => openUrl(TERMS_URL)}
          />
          <ThemedListRow
            Icon={Shield}
            iconColor={t.rings.active.colors[0]}
            label="Privacy Policy"
            showChevron
            onPress={() => openUrl(PRIVACY_URL)}
          />
          <ThemedListRow
            Icon={UserCog}
            iconColor={t.primary}
            label="Manage account"
            showChevron
            onPress={() => navigation.navigate('ManageAccount')}
          />
        </ThemedSection>

        <Text style={styles.version}>Version {APP_VERSION}</Text>
      </ThemedScreen>

      <NumericPickerModal
        visible={picker === 'stepGoal'}
        title="Step goal"
        subtitle="Daily target shown on the Home screen and used for progress."
        value={stepGoal}
        min={1000}
        max={30000}
        step={500}
        unit="steps"
        decimals={0}
        onClose={() => setPicker(null)}
        onConfirm={handleStepGoalChange}
      />

      <NumericPickerModal
        visible={picker === 'targetWeight'}
        title="Target weight"
        subtitle="Your goal body weight used on the Weight card."
        value={preferences.targetWeight}
        min={30}
        max={200}
        step={0.5}
        unit="kg"
        decimals={1}
        onClose={() => setPicker(null)}
        onConfirm={handleTargetWeightChange}
      />

      {showTimePicker ? (
        <DateTimePicker
          mode="time"
          value={(() => {
            const [h, m] = preferences.reminderTime.split(':').map(Number);
            const d = new Date();
            d.setHours(h || 0);
            d.setMinutes(m || 0);
            d.setSeconds(0);
            return d;
          })()}
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
          onChange={handleReminderTimeChange}
        />
      ) : null}

      {/* Unused import guard so Clock tree-shakes clean in some bundler configs. */}
      {false ? <Clock size={0} /> : null}
    </>
  );
}

const useStyles = makeStyles(t => ({
  pickerValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: t.primarySoft,
    flexShrink: 1,
  },
  pickerValueText: {
    ...typeScale.callout,
    fontWeight: '700',
    color: t.primaryText,
    flexShrink: 1,
  },
  reminderTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: t.primarySoft,
  },
  timePillText: {
    ...typeScale.footnote,
    fontWeight: '700',
    color: t.primaryText,
  },
  appearanceControl: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  version: {
    ...typeScale.caption,
    textAlign: 'center',
    color: t.textTertiary,
    marginTop: 4,
    marginBottom: 4,
  },
}));
