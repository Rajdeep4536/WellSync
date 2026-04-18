import { ChevronRight, HelpCircle, KeyRound, RefreshCw, Share2, ShieldAlert, Trash2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { Screen } from '../../../components/common/Screen';
import { useAuth } from '../../../context/AuthContext';
import { deleteAccount } from '../../../services/authService';
import { getGoogleFitStatus, syncGoogleFitSteps } from '../../../services/googleFitService';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  getNotificationSettings,
  type NotificationSettings,
  updateNotificationSettings,
} from '../../../services/notificationSettingsService';
import { storageService } from '../../../services/storageService';
import { AppRootStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import type { DailyLog } from '../../../store/types';
import { theme } from '../../../theme';

type RootNav = NativeStackNavigationProp<AppRootStackParamList>;

type SettingsRowProps = {
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  iconColor: string;
  onPress: () => void;
  destructive?: boolean;
  subLabel?: string;
  rightSlot?: React.ReactNode;
};

function SettingsRow({ label, Icon, iconColor, onPress, destructive, subLabel, rightSlot }: SettingsRowProps) {
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.rowPressed]} onPress={onPress}>
      <View style={styles.rowLeft}>
        <View style={[styles.iconChip, { backgroundColor: `${iconColor}22` }]}>
          <Icon size={16} color={iconColor} />
        </View>
        <View style={styles.rowLabelWrap}>
          <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>{label}</Text>
          {subLabel ? <Text style={styles.rowSubLabel}>{subLabel}</Text> : null}
        </View>
      </View>
      {rightSlot ?? <ChevronRight size={16} color={destructive ? '#F28B9A' : theme.palette.textMuted} />}
    </Pressable>
  );
}

export function SettingsScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation<RootNav>();
  const clearStore = useHealthStore(state => state.clearStore);
  const hydrateDailyData = useHealthStore(state => state.hydrateDailyData);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [googleSyncLoading, setGoogleSyncLoading] = useState(false);
  const [googleFitConnected, setGoogleFitConnected] = useState<boolean | null>(null);
  const [googleFitLastSyncAt, setGoogleFitLastSyncAt] = useState<string | null>(null);
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [notificationSavingKey, setNotificationSavingKey] = useState<keyof NotificationSettings | null>(
    null,
  );

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
      return;
    }
    Alert.alert(title, message);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getGoogleFitStatus(),
      storageService.get<string | null>(storageService.keys.GOOGLE_FIT_LAST_RESTORE_SYNC_AT, null),
      getNotificationSettings(),
    ])
      .then(([status, last, savedNotifications]) => {
        if (!active) {
          return;
        }
        setGoogleFitConnected(status.available && status.authorized);
        setGoogleFitLastSyncAt(last);
        setNotificationSettings(savedNotifications);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setGoogleFitConnected(false);
        setGoogleFitLastSyncAt(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSync = useCallback(async () => {
    if (!user?.uid || googleSyncLoading) {
      return;
    }
    setGoogleSyncLoading(true);
    try {
      const status = await getGoogleFitStatus();
      if (!status.available || !status.authorized) {
        Alert.alert(
          'Google Sync',
          'Google Fit is not connected. Please connect Google Fit first.',
        );
        setGoogleFitConnected(false);
        return;
      }

      const localStepHistory = useHealthStore.getState().stepsHistory;
      const merged = await syncGoogleFitSteps({
        userId: user.uid,
        days: 365,
        localStepsByDate: localStepHistory,
      });
      Object.entries(merged).forEach(([date, steps]) => {
        hydrateDailyData({ date, steps } as Partial<DailyLog>, {
          dateKey: date,
          mergeStrategy: 'max',
        });
      });

      const nowIso = new Date().toISOString();
      await storageService.set(storageService.keys.GOOGLE_FIT_LAST_RESTORE_SYNC_AT, nowIso);
      setGoogleFitLastSyncAt(nowIso);
      setGoogleFitConnected(true);
      showMessage('Google Sync', 'Google Fit data synced successfully.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sync right now.';
      Alert.alert('Google Sync Failed', message);
    } finally {
      setGoogleSyncLoading(false);
    }
  }, [googleSyncLoading, hydrateDailyData, user?.uid]);

  const googleSyncMeta = googleFitConnected
    ? `Connected${googleFitLastSyncAt ? ` • ${new Date(googleFitLastSyncAt).toLocaleString()}` : ''}`
    : 'Not connected';

  const handleNotificationToggle = useCallback(
    async (key: keyof NotificationSettings, value: boolean) => {
      if (notificationSavingKey) {
        return;
      }
      const previous = notificationSettings;
      const optimistic = { ...previous, [key]: value };
      setNotificationSettings(optimistic);
      setNotificationSavingKey(key);
      try {
        const saved = await updateNotificationSettings({ [key]: value }, user?.uid);
        setNotificationSettings(saved);
        showMessage('Notifications', `${value ? 'Enabled' : 'Disabled'} successfully.`);
      } catch (error) {
        setNotificationSettings(previous);
        const message = error instanceof Error ? error.message : 'Unable to update notification setting.';
        Alert.alert('Notification Settings', message);
      } finally {
        setNotificationSavingKey(null);
      }
    },
    [notificationSavingKey, notificationSettings, user?.uid],
  );

  const shareApp = async () => {
    try {
      const appLink = 'https://wellsync.app';
      await Share.share({
        message: `Track your health with WellSync. Download now: ${appLink}`,
      });
    } catch {
      Alert.alert('Share App', 'Unable to open share dialog right now.');
    }
  };

  const openDeleteModal = () => {
    Alert.alert('Delete Account?', 'This action is permanent and cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue',
        style: 'destructive',
        onPress: () => setDeleteModalVisible(true),
      },
    ]);
  };

  const confirmDeleteAccount = async () => {
    if (deleting) {
      return;
    }
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      Alert.alert('Delete Account', "Type 'DELETE' to confirm account removal.");
      return;
    }
    if (user?.isPasswordProvider && !deletePassword.trim()) {
      Alert.alert('Delete Account', 'Current password is required for account deletion.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(user?.isPasswordProvider ? deletePassword : undefined);
      clearStore();
      await logout().catch(() => {});
      setDeleteModalVisible(false);
      showMessage('Account deleted', 'Your account has been permanently deleted.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to delete account at this time.';
      Alert.alert('Delete Account Failed', message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Screen>
        <View>
          <Text style={styles.heading}>Settings</Text>
        </View>

        <AnimatedCard delay={0}>
          <Text style={styles.sectionTitle}>Privacy</Text>
          <SettingsRow
            label="Change Password"
            Icon={KeyRound}
            iconColor="#60A5FA"
            onPress={() => navigation.navigate('ChangePassword')}
          />
          <View style={styles.divider} />
          <SettingsRow
            label="Delete Account"
            Icon={Trash2}
            iconColor="#F28B9A"
            destructive
            onPress={openDeleteModal}
          />
        </AnimatedCard>

        <AnimatedCard delay={60}>
          <Text style={styles.sectionTitle}>Help & Support</Text>
          <SettingsRow
            label="Help & Support"
            Icon={HelpCircle}
            iconColor="#818CF8"
            onPress={() => {
              navigation.navigate('HelpSupport');
            }}
          />
        </AnimatedCard>

        <AnimatedCard delay={120}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.rowLabel}>Water reminders</Text>
              <Text style={styles.rowSubLabel}>Hydration alerts from your schedule</Text>
            </View>
            {notificationSavingKey === 'waterReminders' ? (
              <ActivityIndicator size="small" color={theme.palette.primary} />
            ) : (
              <Switch
                value={notificationSettings.waterReminders}
                onValueChange={value => {
                  handleNotificationToggle('waterReminders', value).catch(() => {});
                }}
                trackColor={{ false: '#4B5563', true: '#14532D' }}
                thumbColor={notificationSettings.waterReminders ? '#22C55E' : '#9CA3AF'}
              />
            )}
          </View>
          <View style={styles.divider} />
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.rowLabel}>Step tracking notifications</Text>
              <Text style={styles.rowSubLabel}>Foreground step updates and service alerts</Text>
            </View>
            {notificationSavingKey === 'stepTracking' ? (
              <ActivityIndicator size="small" color={theme.palette.primary} />
            ) : (
              <Switch
                value={notificationSettings.stepTracking}
                onValueChange={value => {
                  handleNotificationToggle('stepTracking', value).catch(() => {});
                }}
                trackColor={{ false: '#4B5563', true: '#14532D' }}
                thumbColor={notificationSettings.stepTracking ? '#22C55E' : '#9CA3AF'}
              />
            )}
          </View>
          <View style={styles.divider} />
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.rowLabel}>Daily health summary</Text>
              <Text style={styles.rowSubLabel}>One daily reminder to review your health stats</Text>
            </View>
            {notificationSavingKey === 'dailySummary' ? (
              <ActivityIndicator size="small" color={theme.palette.primary} />
            ) : (
              <Switch
                value={notificationSettings.dailySummary}
                onValueChange={value => {
                  handleNotificationToggle('dailySummary', value).catch(() => {});
                }}
                trackColor={{ false: '#4B5563', true: '#14532D' }}
                thumbColor={notificationSettings.dailySummary ? '#22C55E' : '#9CA3AF'}
              />
            )}
          </View>
        </AnimatedCard>

        <AnimatedCard delay={160}>
          <Text style={styles.sectionTitle}>Sync</Text>
          <SettingsRow
            label="Google Sync"
            subLabel={googleSyncMeta}
            Icon={RefreshCw}
            iconColor="#F97316"
            onPress={() => {
              handleGoogleSync().catch(() => {});
            }}
            rightSlot={
              googleSyncLoading ? (
                <ActivityIndicator size="small" color={theme.palette.primary} />
              ) : (
                <ChevronRight size={16} color={theme.palette.textMuted} />
              )
            }
          />
        </AnimatedCard>

        <AnimatedCard delay={220}>
          <Text style={styles.sectionTitle}>Growth</Text>
          <SettingsRow
            label="Share App"
            Icon={Share2}
            iconColor="#22C55E"
            onPress={() => {
              shareApp().catch(() => {});
            }}
          />
        </AnimatedCard>
      </Screen>

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTitleRow}>
              <ShieldAlert size={18} color="#F28B9A" />
              <Text style={styles.modalTitle}>Delete Account?</Text>
            </View>
            <Text style={styles.modalText}>
              This action is permanent and cannot be undone. Type DELETE to continue.
            </Text>
            {user?.isPasswordProvider ? (
              <TextInput
                secureTextEntry
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder="Current password"
                placeholderTextColor={theme.palette.textMuted}
                style={styles.input}
              />
            ) : null}
            <TextInput
              autoCapitalize="characters"
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder="Type DELETE"
              placeholderTextColor={theme.palette.textMuted}
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelButton} onPress={() => setDeleteModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                style={({ pressed }) => [
                  styles.deleteButton,
                  (pressed || deleting) && styles.deleteButtonPressed,
                ]}
                onPress={confirmDeleteAccount}>
                {deleting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.deleteButtonText}>Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  sectionTitle: {
    color: theme.palette.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  row: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: theme.palette.surfaceMuted,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowPressed: {
    opacity: 0.9,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  rowLabelWrap: {
    flex: 1,
    minWidth: 0,
  },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    color: theme.palette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  rowSubLabel: {
    color: theme.palette.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  rowLabelDestructive: {
    color: '#F28B9A',
  },
  toggleRow: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: theme.palette.surfaceMuted,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  toggleCopy: {
    flex: 1,
    minWidth: 0,
  },
  divider: {
    height: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: 16,
    gap: 12,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    color: theme.palette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  modalText: {
    color: theme.palette.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surfaceMuted,
    color: theme.palette.text,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
  },
  cancelButtonText: {
    color: theme.palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5484D',
  },
  deleteButtonPressed: {
    opacity: 0.9,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
