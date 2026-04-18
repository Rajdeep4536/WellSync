import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';

import { theme } from '../../theme';

type UiBubbleProps = PropsWithChildren<{
  text?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  align?: 'center' | 'start';
}>;

export function UiBubble({
  children,
  text,
  style,
  textStyle,
  align = 'center',
}: UiBubbleProps) {
  return (
    <View style={[styles.base, align === 'start' ? styles.alignStart : styles.alignCenter, style]}>
      {children ?? (text ? <Text style={[styles.text, textStyle]}>{text}</Text> : null)}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 16,
    backgroundColor: theme.palette.surfaceMuted,
    justifyContent: 'center',
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  text: {
    color: theme.palette.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
});
