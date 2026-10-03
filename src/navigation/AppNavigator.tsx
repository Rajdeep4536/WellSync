import React, { useMemo } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { CustomTabBar } from '../components/CustomTabBar';
import { theme } from '../theme';
import { buildNavTheme } from '../theme/navigationTheme';
import { THEMED_ROUTES } from '../theme/themedRoutes';
import { useAppTheme } from '../theme/ThemeProvider';
import { HomeScreen } from '../modules/home/screens/HomeScreen';
import { TrendsScreen } from '../modules/trends/screens/TrendsScreen';
import { ReportsScreen } from '../modules/reports/screens/ReportsScreen';
import { SettingsScreen } from '../modules/settings/screens/SettingsScreen';
import { ChangePasswordScreen } from '../modules/settings/screens/ChangePasswordScreen';
import { HelpSupportScreen } from '../modules/settings/screens/HelpSupportScreen';
import { ManageAccountScreen } from '../modules/settings/screens/ManageAccountScreen';
import { AddWidgetScreen } from '../modules/settings/screens/AddWidgetScreen';
import { MoreSettingsScreen } from '../modules/settings/screens/MoreSettingsScreen';
import { AddWaterScreen } from '../modules/water/screens/AddWaterScreen';
import { WaterOverviewScreen } from '../modules/water/screens/WaterOverviewScreen';
import { WaterSettingsScreen } from '../modules/water/screens/WaterSettingsScreen';
import { AppRootStackParamList, TabParamList, WaterStackParamList } from './types';

const RootStack = createNativeStackNavigator<AppRootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();
const WaterStack = createNativeStackNavigator<WaterStackParamList>();

function WaterStackNavigator() {
  const { t } = useAppTheme();
  return (
    <WaterStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: t.bg },
      }}>
      <WaterStack.Screen name="WaterOverview" component={WaterOverviewScreen} />
      <WaterStack.Screen name="AddWater" component={AddWaterScreen} />
      <WaterStack.Screen name="WaterSettings" component={WaterSettingsScreen} />
    </WaterStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        lazy: true,
        // Unmigrated (static dark) tabs keep a dark scene behind them so a
        // lazy first mount doesn't flash the light nav background.
        ...(THEMED_ROUTES.has(route.name)
          ? null
          : { sceneStyle: { backgroundColor: theme.palette.background } }),
      })}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Trends"
        component={TrendsScreen}
        options={{ tabBarLabel: 'Trends' }}
      />
      <Tab.Screen
        name="WaterStack"
        component={WaterStackNavigator}
        options={{ tabBarLabel: 'Water' }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { t, isDark } = useAppTheme();
  const navTheme = useMemo(() => buildNavTheme(t, isDark), [t, isDark]);

  return (
    <NavigationContainer theme={navTheme}>
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.bg },
        }}>
        <RootStack.Screen name="MainTabs" component={MainTabs} />
        <RootStack.Screen name="Reports" component={ReportsScreen} />
        <RootStack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <RootStack.Screen name="HelpSupport" component={HelpSupportScreen} />
        <RootStack.Screen name="ManageAccount" component={ManageAccountScreen} />
        <RootStack.Screen name="AddWidget" component={AddWidgetScreen} />
        <RootStack.Screen name="MoreSettings" component={MoreSettingsScreen} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
