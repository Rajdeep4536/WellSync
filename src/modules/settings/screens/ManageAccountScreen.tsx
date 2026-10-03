import { KeyRound, LogOut, Trash2, TriangleAlert } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { GradientButton } from '../../../components/common/GradientButton';
import { InputField } from '../../../components/common/InputField';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedListRow } from '../../../components/themed/ThemedListRow';
import { ThemedModal } from '../../../components/themed/ThemedModal';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedSection } from '../../../components/themed/ThemedSection';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { useAuth } from '../../../context/AuthContext';
import { deleteAccount } from '../../../services/authService';
import { AppRootStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { typeScale } from '../../../theme/tokens';
import { appAlert } from '../../../utils/feedback';

type Nav = NativeStackNavigationProp<AppRootStackParamList>;

export function ManageAccountScreen() {
  const { t } = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<Nav>();
  const { user, logout } = useAuth();
  const clearStore = useHealthStore(state => state.clearStore);

  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const handleLogout = () => {
    appAlert(
      'Log out?',
      'You will need to sign in again to access your data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await logout();
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ],
      { variant: 'warning' },
    );
  };

  const handleDelete = async () => {
    if (deleting) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      appAlert('Delete Account', "Type 'DELETE' to confirm account removal.", undefined, {
        variant: 'warning',
      });
      return;
    }
    if (user?.isPasswordProvider && !deletePassword.trim()) {
      appAlert('Delete Account', 'Current password is required for account deletion.', undefined, {
        variant: 'warning',
      });
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(user?.isPasswordProvider ? deletePassword : undefined);
      clearStore();
      await logout().catch(() => {});
      setDeleteModalVisible(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to delete account at this time.';
      appAlert('Delete Account Failed', message, undefined, { variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="Manage account"
          subtitle={user?.email ?? undefined}
          onBack={() => navigation.goBack()}
        />

        <ThemedSection title="Security" index={1}>
          <ThemedListRow
            label="Change password"
            sublabel="Update the password you sign in with"
            Icon={KeyRound}
            iconColor={t.rings.water.colors[0]}
            onPress={() => navigation.navigate('ChangePassword')}
          />
          <ThemedListRow
            label="Log out"
            sublabel="Sign out of WellSync on this device"
            Icon={LogOut}
            iconColor={t.warning}
            onPress={handleLogout}
            disabled={loggingOut}
            loading={loggingOut}
            showChevron={false}
          />
        </ThemedSection>

        <ThemedSection
          title="Danger zone"
          index={2}
          footer="Deleting your account permanently removes your profile and health data.">
          <ThemedListRow
            label="Delete account"
            sublabel="Permanent and cannot be undone"
            Icon={Trash2}
            iconColor={t.primary}
            destructive
            onPress={() => setDeleteModalVisible(true)}
            showChevron={false}
          />
        </ThemedSection>
      </ThemedScreen>

      <ThemedModal
        visible={deleteModalVisible}
        onRequestClose={() => setDeleteModalVisible(false)}
        Icon={TriangleAlert}
        title="Delete account?"
        subtitle="This action is permanent and cannot be undone. Type DELETE to continue.">
        {user?.isPasswordProvider ? (
          <InputField
            label="Current password"
            secureTextEntry
            value={deletePassword}
            onChangeText={setDeletePassword}
            placeholder="Current password"
          />
        ) : null}
        <InputField
          label="Confirmation"
          autoCapitalize="characters"
          value={deleteConfirmText}
          onChangeText={setDeleteConfirmText}
          placeholder="Type DELETE"
        />
        <View style={styles.modalActions}>
          {/* AnimatedPressable wraps the button, so flex lives on a plain View. */}
          <View style={styles.modalButton}>
            <GradientButton
              title="Cancel"
              variant="secondary"
              onPress={() => setDeleteModalVisible(false)}
            />
          </View>
          <View style={styles.modalButton}>
            <GradientButton
              title="Delete"
              variant="danger"
              disabled={deleting}
              loading={deleting}
              onPress={handleDelete}
              leftSlot={<Trash2 size={16} color={t.primaryText} />}
            />
          </View>
        </View>
        <Text style={styles.modalNote}>Your data cannot be recovered after deletion.</Text>
      </ThemedModal>
    </>
  );
}

const useStyles = makeStyles(t => ({
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  modalButton: {
    flex: 1,
  },
  modalNote: {
    ...typeScale.caption,
    color: t.textTertiary,
    textAlign: 'center',
  },
}));
