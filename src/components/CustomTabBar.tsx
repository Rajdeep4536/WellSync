import {
  BottomTabBarHeightCallbackContext,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { ChartColumnBig, Droplets, House, Settings } from 'lucide-react-native';
import React, { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from './auth/useReduceMotion';
import { AnimatedPressable } from './common/AnimatedPressable';
import { useAppTheme } from '../theme/ThemeProvider';
import { THEMED_ROUTES } from '../theme/themedRoutes';
import { darkTokens, type ThemeTokens } from '../theme/tokens';

type TabIcon = typeof House;

type TabMeta = {
  label: string;
  icon: TabIcon;
};

const TAB_META: Record<string, TabMeta> = {
  Home: { label: 'Home', icon: House },
  Trends: { label: 'Trends', icon: ChartColumnBig },
  WaterStack: { label: 'Water', icon: Droplets },
  Settings: { label: 'Settings', icon: Settings },
};

type TabItemProps = {
  label: string;
  Icon: TabIcon;
  focused: boolean;
  tb: ThemeTokens;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

const TabItem = memo(function TabItem({
  label,
  Icon,
  focused,
  tb,
  reduceMotion,
  onPress,
  onLongPress,
}: TabItemProps) {
  const pill = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    if (!focused || reduceMotion) {
      pill.stopAnimation();
      pill.setValue(focused ? 1 : 0);
      return;
    }
    pill.setValue(0);
    Animated.spring(pill, {
      toValue: 1,
      damping: 16,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [focused, pill, reduceMotion]);

  const pillStyle = {
    opacity: pill.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp' as const,
    }),
    transform: [
      {
        scale: pill.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
      },
    ],
  };

  const color = focused ? '#FFFFFF' : tb.tabInactive;

  return (
    <View style={styles.tabSlot}>
      <AnimatedPressable
        style={styles.tabButton}
        onPress={onPress}
        onLongPress={onLongPress}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}>
        <View style={styles.tabContent}>
          <View style={styles.iconWrap}>
            {focused ? (
              <Animated.View style={[styles.activePill, pillStyle]}>
                <LinearGradient
                  colors={tb.primaryGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.activePillFill}
                />
              </Animated.View>
            ) : null}
            <View style={focused ? styles.iconFocused : null}>
              <Icon size={22} color={color} />
            </View>
          </View>
          <Text
            style={[
              styles.label,
              focused
                ? [styles.labelFocused, { color: tb.text }]
                : { color: tb.tabInactive },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail">
            {label}
          </Text>
        </View>
      </AnimatedPressable>
    </View>
  );
});

export const CustomTabBar = memo(function CustomTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 10);
  const onTabBarHeight = React.useContext(BottomTabBarHeightCallbackContext);
  const { t } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const focusedName = state.routes[state.index]?.name;
  // Unmigrated (dark) screens keep the dark bar even in light mode.
  const tb = focusedName && THEMED_ROUTES.has(focusedName) ? t : darkTokens;
  const isLightBar = tb.scheme === 'light';

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: bottomPadding,
          backgroundColor: tb.tabBarBg,
          borderTopColor: tb.tabBarBorder,
        },
        isLightBar ? styles.containerLightShadow : null,
      ]}
      onLayout={e => onTabBarHeight?.(e.nativeEvent.layout.height)}>
      <View style={styles.tabRow}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const isFocused = state.index === index;
          const fallback = TAB_META[route.name] ?? { label: route.name, icon: House };
          const tabBarLabel = descriptor?.options?.tabBarLabel;
          const label = typeof tabBarLabel === 'string'
            ? tabBarLabel
            : fallback.label;
          const Icon = fallback.icon;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              label={label}
              Icon={Icon}
              focused={isFocused}
              tb={tb}
              reduceMotion={reduceMotion}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 10,
  },
  containerLightShadow: {
    shadowColor: '#1B2440',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 58,
  },
  tabSlot: {
    flex: 1,
    minWidth: 0,
    alignItems: 'stretch',
  },
  tabButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 16,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  tabContent: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  iconWrap: {
    width: 52,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    overflow: 'hidden',
  },
  activePillFill: {
    flex: 1,
    borderRadius: 16,
  },
  iconFocused: {
    transform: [{ scale: 1.06 }],
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
    includeFontPadding: false,
    maxWidth: '100%',
  },
  labelFocused: {
    fontWeight: '600',
  },
});
