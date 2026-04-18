import {
  BottomTabBarHeightCallbackContext,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { ChartColumnBig, Droplets, House, Settings } from 'lucide-react-native';
import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable } from './common/AnimatedPressable';
import { theme } from '../theme';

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
  onPress: () => void;
  onLongPress: () => void;
};

const TabItem = memo(function TabItem({
  label,
  Icon,
  focused,
  onPress,
  onLongPress,
}: TabItemProps) {
  return (
    <View style={styles.tabSlot}>
      <AnimatedPressable
        style={styles.tabButton}
        onPress={onPress}
        onLongPress={onLongPress}>
        <View style={styles.tabContent}>
          <View style={styles.iconWrap}>
            {focused ? (
              <LinearGradient
                colors={['#F94144', '#D31B00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.activeIconBg}
              />
            ) : null}
            <Icon size={23} color={focused ? '#FFFFFF' : theme.palette.textMuted} />
          </View>
          <Text
            style={[styles.label, { color: focused ? '#FFFFFF' : theme.palette.textMuted }]}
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

  return (
    <View
      style={[styles.container, { paddingBottom: bottomPadding }]}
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
    backgroundColor: 'rgba(20,20,20,0.85)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    paddingTop: 10,
    paddingHorizontal: 10,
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
    gap: 6,
    position: 'relative',
    paddingVertical: 6,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 1,
  },
  activeIconBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    shadowColor: '#F94144',
    shadowOpacity: 0.32,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    zIndex: 1,
    maxWidth: '100%',
  },
});
