import React, { PropsWithChildren } from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../../theme';

type SafeScreenProps = PropsWithChildren<{
  style?: ViewStyle;
  edges?: Edge[];
}>;

const DEFAULT_EDGES: Edge[] = ['top', 'bottom'];

export function SafeScreen({ children, style, edges = DEFAULT_EDGES }: SafeScreenProps) {
  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, style]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.palette.background,
  },
});
