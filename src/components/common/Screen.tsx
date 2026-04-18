import React, { PropsWithChildren } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';

import { SafeScreen } from './SafeScreen';
import { theme } from '../../theme';

type ScreenProps = PropsWithChildren<{
  scrollable?: boolean;
  contentStyle?: ViewStyle;
}>;

export function Screen({
  children,
  scrollable = true,
  contentStyle,
}: ScreenProps) {
  const { height, width } = useWindowDimensions();
  const isSmallScreen = height < 740;
  const isTablet = width >= 768;
  const horizontalPadding = isTablet ? 24 : theme.spacing.md;
  const cardGap = isSmallScreen ? theme.spacing.sm : theme.spacing.md;
  const bottomPadding = (isSmallScreen ? theme.spacing.xl : theme.spacing.xxl) + 72;

  if (scrollable) {
    return (
      <SafeScreen>
        <ScrollView
          contentContainerStyle={[
            styles.scrollBase,
            {
              gap: cardGap,
              paddingTop: theme.spacing.sm,
              paddingBottom: bottomPadding,
              paddingHorizontal: horizontalPadding,
            },
            contentStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.inner, isTablet && styles.innerTablet]}>{children}</View>
        </ScrollView>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen>
      <View
        style={[
          styles.container,
          {
            paddingTop: theme.spacing.sm,
            paddingBottom: theme.spacing.sm,
            paddingHorizontal: horizontalPadding,
          },
          contentStyle,
        ]}>
        <View style={[styles.inner, isTablet && styles.innerTablet]}>{children}</View>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  scrollBase: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
  },
  inner: {
    width: '100%',
    flexGrow: 1,
    gap: theme.spacing.md,
  },
  innerTablet: {
    alignSelf: 'center',
    maxWidth: 520,
  },
});
