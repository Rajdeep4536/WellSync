import { ChevronLeft, Grid } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { AnimatedCard } from '../../../components/common/AnimatedCard';
import { Screen } from '../../../components/common/Screen';
import { theme } from '../../../theme';

export function AddWidgetScreen() {
  const navigation = useNavigation();

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft color={theme.palette.text} size={20} />
        </Pressable>
        <Text style={styles.heading}>Add widget</Text>
      </View>

      <AnimatedCard>
        <View style={styles.iconWrap}>
          <Grid color={theme.palette.primary} size={24} />
        </View>
        <Text style={styles.title}>Home-screen widget coming soon</Text>
        <Text style={styles.body}>
          Long-press your device home screen → Widgets → WellSync to add a quick
          view of your step count and water intake once this feature ships.
        </Text>
      </AnimatedCard>
    </Screen>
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
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(249, 65, 68, 0.12)',
    marginBottom: 10,
  },
  title: {
    color: theme.palette.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  body: {
    color: theme.palette.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
});
