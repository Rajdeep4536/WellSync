import React, { PropsWithChildren } from 'react';
import { ViewStyle } from 'react-native';

import { ThemedScreen } from '../themed/ThemedScreen';

type ScreenProps = PropsWithChildren<{
  scrollable?: boolean;
  contentStyle?: ViewStyle;
  /** Soft tinted wash behind the top of the screen. */
  backdrop?: boolean;
}>;

/**
 * Internal-app screen container. Delegates to ThemedScreen (identical
 * layout maths, theme background). Auth / onboarding use SafeScreen
 * directly and stay dark.
 */
export function Screen({ children, scrollable = true, contentStyle, backdrop }: ScreenProps) {
  return (
    <ThemedScreen scrollable={scrollable} contentStyle={contentStyle} backdrop={backdrop}>
      {children}
    </ThemedScreen>
  );
}
