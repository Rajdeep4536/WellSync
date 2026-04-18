import React, { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type IconBoxProps = PropsWithChildren<{
  colors?: readonly [string, string] | [string, string];
  size?: number;
  radius?: number;
  style?: ViewStyle;
}>;

export function IconBox({
  children,
  colors,
  size = 36,
  radius,
  style,
}: IconBoxProps) {
  const effectiveRadius = radius ?? Math.floor(size / 2);
  const sizeStyle: ViewStyle = { width: size, height: size, borderRadius: effectiveRadius };

  if (colors) {
    return (
      <LinearGradient
        colors={[...colors]}
        style={[styles.base, sizeStyle, style]}>
        {children}
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.base, styles.solid, sizeStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  solid: {
    backgroundColor: theme.palette.surfaceMuted,
  },
});
