import React, { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../../theme';

type SettingsCardProps = PropsWithChildren<{
  title: string;
  style?: StyleProp<ViewStyle>;
}>;

export function SettingsCard({ title, style, children }: SettingsCardProps) {
  return (
    <View style={[styles.wrap, style]}>
      <LinearGradient colors={['#2E3037', '#2A2C33']} style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  card: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    color: theme.palette.textMuted,
    fontSize: 15,
    marginBottom: 8,
  },
});
