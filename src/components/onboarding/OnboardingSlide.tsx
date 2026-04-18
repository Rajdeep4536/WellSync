import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type OnboardingSlideProps = {
  title: string;
  subtitle: string;
};

export const OnboardingSlide = React.memo(function OnboardingSlide({
  title,
  subtitle,
}: OnboardingSlideProps) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1A2533', '#111923']}
        style={styles.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}>
        <View style={styles.heartOuter}>
          <View style={styles.heartInner} />
        </View>
      </LinearGradient>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  hero: {
    width: 220,
    height: 220,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.palette.border,
  },
  heartOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: theme.palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.palette.primary,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  heartInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.palette.accent,
  },
  title: {
    color: theme.palette.text,
    fontSize: theme.typography.heading,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: theme.palette.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 22,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
    maxWidth: 280,
  },
});
