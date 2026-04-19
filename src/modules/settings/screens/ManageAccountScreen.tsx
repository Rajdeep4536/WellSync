import { ChevronLeft, KeyRound, LogOut, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { Screen } from '../../../components/common/Screen';
import { useAuth } from '../../../context/AuthContext';
import { deleteAccount } from '../../../services/authService';
import { AppRootStackParamList } from '../../../navigation/types';
import { useHealthStore } from '../../../store/useHealthStore';
import { theme } from '../../../theme';

type Nav = NativeStackNavigationProp<AppRootStackParamList>;

export function ManageAccountScreen() {
  const navigation = useNavigation<Nav>();
  const { user, logout } = useAuth();
  const clearStore = useHealthStore(state => state.clearStore);

  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const handleLogout = () => {
    Alert.alert('Log out?', 'You will need to sign in again to access your data.', [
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
    ]);
  };

  const handleDelete = async () => {
    if (deleting) return;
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
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft color={theme.palette.text} size={20} />
          </Pressable>
          <Text style={styles.heading}>Manage account</Text>
        </View>

        <AnimatedCard>
          <Pressable style={styles.row} onPress={() => navigation.navigate('ChangePassword')}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconChip, { backgroundColor: '#60A5FA22' }]}>
                <KeyRound color="#60A5FA" size={16} />
              </View>
              <Text style={styles.rowLabel}>Change password</Text>
            </View>
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.row} onPress={handleLogout} disabled={loggingOut}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconChip, { backgroundColor: '#F5A62322' }]}>
                <LogOut color="#F5A623" size={16} />
              </View>
              <Text style={styles.rowLabel}>Log out</Text>
            </View>
            {loggingOut ? <ActivityIndicator size="small" color={theme.palette.primary} /> : null}
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            style={styles.row}
            onPress={() => setDeleteModalVisible(true)}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconChip, { backgroundColor: '#F28B9A22' }]}>
                <Trash2 color="#F28B9A" size={16} />
              </View>
              <Text style={[styles.rowLabel, styles.rowLabelDestructive]}>
                Delete account
              </Text>
            </View>
          </Pressable>
        </AnimatedCard>
      </Screen>

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete account?</Text>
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
              <Pressable
                style={styles.cancelButton}
                onPress={() => setDeleteModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleting}
                style={({ pressed }) => [
                  styles.deleteButton,
                  (pressed || deleting) && styles.deleteButtonPressed,
                ]}
                onPress={handleDelete}>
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
  rowLabelDestructive: { color: '#F28B9A' },
  divider: { height: 1, backgroundColor: theme.palette.border, marginVertical: 4 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: 18,
    gap: 12,
  },
  modalTitle: { color: theme.palette.text, fontSize: 18, fontWeight: '800' },
  modalText: { color: theme.palette.textMuted, fontSize: 13, lineHeight: 20 },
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
  modalActions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
  cancelButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.palette.surfaceMuted,
  },
  cancelButtonText: { color: theme.palette.text, fontSize: 13, fontWeight: '700' },
  deleteButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5484D',
  },
  deleteButtonPressed: { opacity: 0.9 },
  deleteButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
