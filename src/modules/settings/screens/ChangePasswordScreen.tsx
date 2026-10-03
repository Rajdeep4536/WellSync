import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CircleAlert, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { GradientButton } from '../../../components/common/GradientButton';
import { InputField } from '../../../components/common/InputField';
import { ThemedCard } from '../../../components/themed/ThemedCard';
import { ThemedHeader } from '../../../components/themed/ThemedHeader';
import { ThemedScreen } from '../../../components/themed/ThemedScreen';
import { ThemedStatusBar } from '../../../components/themed/ThemedStatusBar';
import { changePassword } from '../../../services/authService';
import { AppRootStackParamList } from '../../../navigation/types';
import { makeStyles } from '../../../theme/makeStyles';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { typeScale } from '../../../theme/tokens';
import { appAlert, appToast } from '../../../utils/feedback';

type Props = NativeStackScreenProps<AppRootStackParamList, 'ChangePassword'>;

export function ChangePasswordScreen({ navigation }: Props) {
  const { t } = useAppTheme();
  const styles = useStyles();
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

  // Presentation only: nothing typed yet.
  const pristine = !currentPassword && !newPassword && !confirmPassword;

  const handleSubmit = async () => {
    if (saving) {
      return;
    }
    if (validationError) {
      appAlert('Validation error', validationError, undefined, { variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      appToast('Password updated successfully.', { variant: 'success' });
      navigation.goBack();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to change password.';
      appAlert('Change password failed', message, undefined, { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const lockIcon = <LockKeyhole size={18} color={t.textTertiary} />;

  return (
    <>
      <ThemedStatusBar />
      <ThemedScreen backdrop>
        <ThemedHeader
          title="Change Password"
          subtitle="Use at least 6 characters, different from your current one."
          onBack={() => navigation.goBack()}
        />

        <ThemedCard index={1}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionLabel}>Current</Text>
          </View>
          <InputField
            label="Current password"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Enter current password"
            leftSlot={lockIcon}
          />
        </ThemedCard>

        <ThemedCard index={2}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionLabel}>New</Text>
            <KeyRound size={16} color={t.textTertiary} />
          </View>
          <InputField
            label="New password"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Enter new password"
            leftSlot={lockIcon}
          />
          <InputField
            label="Confirm password"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Confirm new password"
            leftSlot={lockIcon}
          />

          {validationError ? (
            <View style={styles.errorRow}>
              {/* Untouched form: same message, shown as a neutral hint. */}
              <CircleAlert size={15} color={pristine ? t.textTertiary : t.primaryText} />
              <Text style={[styles.error, pristine && styles.hint]}>{validationError}</Text>
            </View>
          ) : (
            <View style={styles.okRow}>
              <ShieldCheck size={15} color={t.success} />
              <Text style={styles.ok}>Looks good. Ready to update.</Text>
            </View>
          )}
        </ThemedCard>

        <GradientButton
          title="Update Password"
          disabled={saving}
          loading={saving}
          onPress={handleSubmit}
          accessibilityLabel="Update password"
        />
      </ThemedScreen>
    </>
  );
}

const useStyles = makeStyles(t => ({
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    ...typeScale.headline,
    color: t.text,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  error: {
    ...typeScale.footnote,
    color: t.primaryText,
    flex: 1,
  },
  hint: {
    color: t.textSecondary,
  },
  okRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ok: {
    ...typeScale.footnote,
    color: t.success,
    flex: 1,
  },
}));
