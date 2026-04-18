import dayjs from 'dayjs';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, User } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
};

export function AppHeader({ title, subtitle }: AppHeaderProps) {
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          {subtitle ?? dayjs().format('dddd, MMM D')}
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.iconButton}>
          <Bell color={theme.palette.textMuted} size={18} />
          <View style={styles.dot} />
        </Pressable>
        <Pressable>
          <LinearGradient
            colors={[theme.palette.primary, theme.palette.accent]}
            style={styles.profileButton}>
            <User color={theme.palette.text} size={18} />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
  },
  title: {
    color: theme.palette.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 4,
    color: theme.palette.textMuted,
    fontSize: theme.typography.caption,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: theme.palette.surfaceMuted,
  },
  profileButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  dot: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.palette.accent,
    borderWidth: 1,
    borderColor: theme.palette.background,
  },
});
