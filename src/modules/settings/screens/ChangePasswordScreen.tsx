import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronLeft, LockKeyhole } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';

import { Screen } from '../../../components/common/Screen';
import { changePassword } from '../../../services/authService';
import { AppRootStackParamList } from '../../../navigation/types';
import { theme } from '../../../theme';

type Props = NativeStackScreenProps<AppRootStackParamList, 'ChangePassword'>;

export function ChangePasswordScreen({ navigation }: Props) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const validationError = useMemo(() => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return 'All fields are required.';
    }
    if (newPassword.length < 6) {
      return 'New password must be at least 6 characters.';
    }
    if (newPassword !== confirmPassword) {
      return 'New password and confirm password do not match.';
    }
    if (currentPassword === newPassword) {
      return 'New password must be different from current password.';
    }
    return null;
  }, [confirmPassword, currentPassword, newPassword]);

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
      return;
    }
    Alert.alert(title, message);
  };

  const handleSubmit = async () => {
    if (saving) {
      return;
    }
    if (validationError) {
      Alert.alert('Validation error', validationError);
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      showMessage('Success', 'Password updated successfully.');
      navigation.goBack();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to change password.';
      Alert.alert('Change password failed', message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.text} size={22} />
        </Pressable>
        <Text style={styles.heading}>Change Password</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <LockKeyhole size={16} color={theme.palette.textMuted} />
          <Text style={styles.label}>Current password</Text>
        </View>
        <TextInput
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
          style={styles.input}
          placeholder="Enter current password"
          placeholderTextColor={theme.palette.textMuted}
        />

        <View style={styles.row}>
          <LockKeyhole size={16} color={theme.palette.textMuted} />
          <Text style={styles.label}>New password</Text>
        </View>
        <TextInput
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
          style={styles.input}
          placeholder="Enter new password"
          placeholderTextColor={theme.palette.textMuted}
        />

        <View style={styles.row}>
          <LockKeyhole size={16} color={theme.palette.textMuted} />
          <Text style={styles.label}>Confirm password</Text>
        </View>
        <TextInput
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          style={styles.input}
          placeholder="Confirm new password"
          placeholderTextColor={theme.palette.textMuted}
        />

        {validationError ? <Text style={styles.error}>{validationError}</Text> : null}

        <Pressable
          disabled={saving}
          style={({ pressed }) => [styles.saveButton, (pressed || saving) && styles.saveButtonPressed]}
          onPress={handleSubmit}>
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveButtonText}>Update Password</Text>
          )}
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    color: theme.palette.text,
    fontSize: 28,
    fontWeight: '800',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.palette.border,
    backgroundColor: theme.palette.surface,
    padding: 16,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  label: {
    color: theme.palette.textSoft,
    fontSize: 13,
    fontWeight: '700',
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
  error: {
    color: '#F28B9A',
    fontSize: 12,
    marginTop: 2,
  },
  saveButton: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: theme.palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveButtonPressed: {
    opacity: 0.9,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
