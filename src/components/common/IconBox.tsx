import React, { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { makeStyles } from '../../theme/makeStyles';

type IconBoxProps = PropsWithChildren<{
  colors?: readonly [string, string] | [string, string];
  size?: number;
  radius?: number;
  style?: ViewStyle;
}>;

/**
 * Gradient (colors) or solid icon container. The gradient path is
 * theme-independent (Home relies on it); the solid fallback uses t.surface2.
 */
export function IconBox({
  children,
  colors,
  size = 36,
  radius,
  style,
}: IconBoxProps) {
  const themed = useStyles();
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
    <View style={[styles.base, themed.solid, sizeStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const useStyles = makeStyles(t => ({
  solid: {
    backgroundColor: t.surface2,
  },
}));
