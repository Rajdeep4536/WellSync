import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: { email?: string } | undefined;
};

export type TabParamList = {
  Home: undefined;
  Trends: undefined;
  WaterStack: NavigatorScreenParams<WaterStackParamList> | undefined;
  Settings: undefined;
};

export type WaterStackParamList = {
  WaterOverview: undefined;
  AddWater: undefined;
  WaterSettings: undefined;
};

export type AppRootStackParamList = {
  MainTabs: undefined;
  Reports: {
    initialMetric?: 'steps' | 'calories' | 'distance' | 'time';
    initialRange?: 'Day' | 'Week' | 'Month' | 'Year';
  } | undefined;
  ChangePassword: undefined;
  HelpSupport: undefined;
  ManageAccount: undefined;
  AddWidget: undefined;
  MoreSettings: undefined;
};
