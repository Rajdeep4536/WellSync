import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import {
  AlertTriangle,
  Bell,
  Clock,
  Droplets,
  Flame,
  Footprints,
  Grid,
  Info,
  RefreshCw,
  Scale,
  Share2,
  Shield,
  SlidersHorizontal,
  UserCog,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Screen } from '../../../components/common/Screen';
import { useAuth } from '../../../context/AuthContext';
import { syncSteps } from '../../../services/healthService';
import { savePreferences } from '../../../services/preferencesService';
import {
  cancelDailyReminder,
  scheduleDailyReminder,
} from '../../../services/reminderService';
import { saveGoals } from '../../../services/firestoreService';
import { AppRootStackParamList, WaterStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';
import { NumericPickerModal } from '../components/NumericPickerModal';

type RootNav = NativeStackNavigationProp<AppRootStackParamList>;
type WaterNav = NativeStackNavigationProp<WaterStackParamList>;

const TERMS_URL = 'https://wellsync.app/terms';
const PRIVACY_URL = 'https://wellsync.app/privacy';
const APP_VERSION = '1.5.1106A';

type PickerKey = 'stepGoal' | 'targetWeight' | null;

// --- Small sub-components --------------------------------------------------

type RowProps = {
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  subLabel?: string;
  rightValue?: string;
  rightValueAccent?: string;
  rightTrailing?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
};

function Row({
  Icon,
  label,
  subLabel,
  rightValue,
  rightValueAccent,
  rightTrailing,
  onPress,
  showChevron,
}: RowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}>
      <View style={styles.rowLeft}>
        <Icon size={18} color={theme.palette.textSoft} />
        <View style={styles.rowCopy}>
          <Text style={styles.rowLabel}>{label}</Text>
          {subLabel ? <Text style={styles.rowSub}>{subLabel}</Text> : null}
        </View>
      </View>
      <View style={styles.rowRight}>
        {rightValue ? (
          <Text
            style={[
              styles.rowValue,
              rightValueAccent ? { color: rightValueAccent } : null,
            ]}>
            {rightValue}
          </Text>
        ) : null}
        {rightTrailing}
        {showChevron ? (
          <Text style={styles.chevron}>›</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function SectionHeader({ label }: { label: string }) {
  return <Text style={styles.sectionHeader}>{label}</Text>;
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

  const lastSyncLabel = useMemo(() => {
    if (!lastCloudSyncAt) return 'Never';
    return dayjs(lastCloudSyncAt).format('MMM D HH:mm');
  }, [lastCloudSyncAt]);

  const reminderLabel = useMemo(() => {
    const [h, m] = preferences.reminderTime.split(':').map(Number);
    const t = dayjs()
      .hour(h || 0)
      .minute(m || 0);
    return t.format('hh:mm A');
  }, [preferences.reminderTime]);

  const handleSync = useCallback(async () => {
    if (!user?.uid || syncLoading) return;
    setSyncLoading(true);
    try {
      const result = await syncSteps(user.uid);
      markCloudSync();
      if (!result.ok) {
        Alert.alert(
          'Sync',
          result.reason === 'no_permission'
            ? 'Health Connect permission is not granted. Please enable it from system settings.'
            : 'Health Connect is not available on this device.',
        );
        return;
      }
      if (Platform.OS === 'android') {
        Alert.alert('Synced', `${result.steps.toLocaleString()} steps synced.`);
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
          'Track your steps, water, and daily health habits with WellSync. https://wellsync.app',
      });
    } catch {
      Alert.alert('Share App', 'Unable to open share dialog right now.');
    }
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert('Link', 'Could not open the link. Please try again later.'),
    );
  };

  const avatarLetter = (user?.email ?? user?.name ?? 'G').charAt(0).toUpperCase();

  return (
    <>
      <Screen>
        <View style={styles.topRow}>
          <Text style={styles.heading}>Settings</Text>
          <Pressable
            style={styles.headerButton}
            onPress={() => navigation.navigate('HelpSupport')}>
            <AlertTriangle color={theme.palette.text} size={18} />
          </Pressable>
        </View>

        {/* --- User account card --- */}
        <View style={styles.card}>
          <View style={styles.accountRow}>
            <View style={styles.accountAvatar}>
              <Text style={styles.accountAvatarText}>{avatarLetter}</Text>
            </View>
            <View style={styles.accountCopy}>
              <Text style={styles.accountEmail} numberOfLines={1}>
                {user?.email ?? user?.name ?? 'Not signed in'}
              </Text>
              <Text style={styles.accountMeta}>Last sync: {lastSyncLabel}</Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.syncBadge,
                pressed && styles.syncBadgePressed,
              ]}
              onPress={handleSync}
              disabled={syncLoading}>
              {syncLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <RefreshCw color="#FFFFFF" size={18} />
              )}
            </Pressable>
          </View>
        </View>

        {/* --- HOT section --- */}
        <SectionHeader label="HOT" />
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Flame size={18} color={theme.palette.textSoft} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowLabel}>Streak counter</Text>
                <Text style={styles.rowSub}>
                  Display your streak days on "Today" page
                </Text>
              </View>
            </View>
            <Switch
              value={preferences.showStreak}
              onValueChange={handleStreakToggle}
              trackColor={{ false: '#3A3F46', true: 'rgba(249, 65, 68, 0.4)' }}
              thumbColor={preferences.showStreak ? theme.palette.primary : '#9CA3AF'}
            />
          </View>
          <View style={styles.divider} />
          <Row
            Icon={Grid}
            label="Add Widget"
            showChevron
            onPress={() => navigation.navigate('AddWidget')}
          />
          <View style={styles.divider} />
          <Row
            Icon={Footprints}
            label="Step Goal"
            rightValue={`${stepGoal.toLocaleString()}`}
            rightValueAccent={theme.palette.primary}
            rightTrailing={<Text style={styles.caretRed}>▾</Text>}
            onPress={() => setPicker('stepGoal')}
          />
          <View style={styles.divider} />
          <Row
            Icon={Scale}
            label="Target weight"
            rightValue={`${preferences.targetWeight} kg`}
            rightValueAccent={theme.palette.primary}
            rightTrailing={<Text style={styles.caretRed}>▾</Text>}
            onPress={() => setPicker('targetWeight')}
          />
          <View style={styles.divider} />
          <Row
            Icon={Droplets}
            label="Water Tracker Settings"
            showChevron
            onPress={() => waterNavigation.navigate('WaterSettings')}
          />
          <View style={styles.divider} />
          <Row
            Icon={SlidersHorizontal}
            label="MORE"
            subLabel="Weight, Step length"
            showChevron
            onPress={() => navigation.navigate('MoreSettings')}
          />
        </View>

        {/* --- General section --- */}
        <SectionHeader label="General" />
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Bell size={18} color={theme.palette.textSoft} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowLabel}>Reminder</Text>
                <Text style={styles.rowSub}>Every day</Text>
              </View>
            </View>
            <View style={styles.reminderRight}>
              <Pressable
                onPress={() => setShowTimePicker(true)}
                style={({ pressed }) => pressed && { opacity: 0.7 }}>
                <Text style={[styles.rowValue, { color: theme.palette.primary }]}>
                  {reminderLabel}
                </Text>
              </Pressable>
              <Switch
                value={preferences.reminderEnabled}
                onValueChange={value => {
                  handleReminderToggle(value).catch(() => {});
                }}
                trackColor={{ false: '#3A3F46', true: 'rgba(249, 65, 68, 0.4)' }}
                thumbColor={
                  preferences.reminderEnabled ? theme.palette.primary : '#9CA3AF'
                }
              />
            </View>
          </View>
          <View style={styles.divider} />
          <Row
            Icon={Share2}
            label="Share with friends"
            showChevron
            onPress={() => {
              shareApp().catch(() => {});
            }}
          />
          <View style={styles.divider} />
          <Row
            Icon={Info}
            label="Terms of Use"
            showChevron
            onPress={() => openUrl(TERMS_URL)}
          />
          <View style={styles.divider} />
          <Row
            Icon={Shield}
            label="Privacy Policy"
            showChevron
            onPress={() => openUrl(PRIVACY_URL)}
          />
          <View style={styles.divider} />
          <Row
            Icon={UserCog}
            label="Manage account"
            showChevron
            onPress={() => navigation.navigate('ManageAccount')}
          />
        </View>

        <Text style={styles.version}>Version {APP_VERSION}</Text>
      </Screen>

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

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },

  card: {
    backgroundColor: theme.palette.surfaceMuted,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },

  sectionHeader: {
    color: theme.palette.textMuted,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 2,
    paddingHorizontal: 2,
  },

  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingVertical: 6,
  },
  accountAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountAvatarText: {
    color: '#4285F4',
    fontSize: 18,
    fontWeight: '800',
  },
  accountCopy: {
    flex: 1,
    minWidth: 0,
  },
  accountEmail: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  accountMeta: {
    color: theme.palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  syncBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBadgePressed: {
    opacity: 0.85,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  rowPressed: {
    opacity: 0.85,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
  },
  rowLabel: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    color: theme.palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reminderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowValue: {
    color: theme.palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  caretRed: {
    color: theme.palette.primary,
    fontSize: 11,
    marginLeft: 2,
  },
  chevron: {
    color: theme.palette.textMuted,
    fontSize: 20,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: theme.palette.border,
    marginLeft: 30,
    opacity: 0.6,
  },
  version: {
    textAlign: 'center',
    color: theme.palette.textMuted,
    fontSize: 11,
    marginTop: 6,
    marginBottom: 4,
  },
});
