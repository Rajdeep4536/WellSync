import { RefreshCw } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { AnimatedPressable } from '../common/AnimatedPressable';
import { ThemedCard } from '../themed/ThemedCard';
import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type ProfileCardProps = {
  avatarLetter: string;
  title: string;
  lastSyncLabel: string;
  syncLoading: boolean;
  onSync: () => void;
  index?: number;
};

/**
 * Settings profile header: gradient avatar, account line, last-sync meta and
 * a round gradient sync button. Purely presentational.
 */
export function ProfileCard({
  avatarLetter,
  title,
  lastSyncLabel,
  syncLoading,
  onSync,
  index = 0,
}: ProfileCardProps) {
  const { t } = useAppTheme();
  const styles = useStyles();

  return (
    <ThemedCard variant="hero" index={index}>
      <View style={styles.row}>
        <LinearGradient
          colors={t.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.avatar}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
        </LinearGradient>
        <View style={styles.copy}>
          <Text style={styles.overline}>Account</Text>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.dot} />
            <Text style={styles.meta} numberOfLines={1}>
              Last sync: {lastSyncLabel}
            </Text>
          </View>
        </View>
        <AnimatedPressable
          onPress={onSync}
          disabled={syncLoading}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Sync steps now"
          accessibilityState={{ disabled: syncLoading, busy: syncLoading }}>
          <LinearGradient
            colors={t.primaryGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.syncButton}>
            {syncLoading ? (
              <ActivityIndicator color={t.onAccent} size="small" />
            ) : (
              <RefreshCw color={t.onAccent} size={20} />
            )}
          </LinearGradient>
        </AnimatedPressable>
      </View>
    </ThemedCard>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.border,
  },
  avatarText: {
    ...typeScale.title2,
    fontWeight: '800',
    color: t.onAccent,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  overline: {
    ...typeScale.overline,
    color: t.textSecondary,
  },
  title: {
    ...typeScale.headline,
    color: t.text,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: t.success,
  },
  meta: {
    ...typeScale.caption,
    color: t.textSecondary,
    flexShrink: 1,
  },
  syncButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
