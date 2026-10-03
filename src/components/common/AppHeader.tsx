import dayjs from 'dayjs';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, User } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';

import { makeStyles } from '../../theme/makeStyles';
import { useAppTheme } from '../../theme/ThemeProvider';
import { typeScale } from '../../theme/tokens';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
};

export function AppHeader({ title, subtitle }: AppHeaderProps) {
  const { t } = useAppTheme();
  const styles = useStyles();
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
          <Bell color={t.textSecondary} size={18} />
          <View style={styles.dot} />
        </Pressable>
        <Pressable>
          <LinearGradient
            colors={[t.primary, t.accent]}
            style={styles.profileButton}>
            <User color={t.onAccent} size={18} />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  title: {
    ...typeScale.title2,
    color: t.text,
  },
  subtitle: {
    ...typeScale.caption,
    marginTop: 4,
    color: t.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: t.surface2,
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
    backgroundColor: t.accent,
    borderWidth: 1,
    borderColor: t.bg,
  },
}));
