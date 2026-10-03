import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import React, { PropsWithChildren, useContext } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../../theme';
import { useAppTheme } from '../../theme/ThemeProvider';

type ThemedScreenProps = PropsWithChildren<{
  scrollable?: boolean;
  contentStyle?: ViewStyle;
  /** Soft tinted wash behind the top of the screen. */
  backdrop?: boolean;
}>;

// Inside the tab navigator the tab bar already pads for the bottom inset,
// so tab screens only take the top edge (else a blank strip shows above it).
const EDGES_STANDALONE: Edge[] = ['top', 'bottom'];
const EDGES_IN_TABS: Edge[] = ['top'];
const BACKDROP_HEIGHT = 320;

/**
 * Theme-aware twin of common/Screen (same layout maths), for screens that
 * have migrated to the light/dark tokens.
 */
export function ThemedScreen({
  children,
  scrollable = true,
  contentStyle,
  backdrop = false,
}: ThemedScreenProps) {
  const { t } = useAppTheme();
  const { height, width } = useWindowDimensions();
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const isSmallScreen = height < 740;
  const isTablet = width >= 768;
  const horizontalPadding = isTablet ? 24 : theme.spacing.md;
  const cardGap = isSmallScreen ? theme.spacing.sm : theme.spacing.md;
  // The tab bar sits below the scene (not over it), so only breathing room is needed.
  const bottomPadding = isSmallScreen ? theme.spacing.xl : theme.spacing.xxl;

  const wash = backdrop ? (
    <LinearGradient
      pointerEvents="none"
      colors={t.backdropWash}
      style={styles.backdrop}
    />
  ) : null;

  return (
    <SafeAreaView
      edges={inTabs ? EDGES_IN_TABS : EDGES_STANDALONE}
      style={[styles.safeArea, { backgroundColor: t.bg }]}>
      {wash}
      {scrollable ? (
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
      ) : (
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
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BACKDROP_HEIGHT,
  },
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
