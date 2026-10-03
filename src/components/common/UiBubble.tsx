import React, { PropsWithChildren } from 'react';
import { StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';

import { makeStyles } from '../../theme/makeStyles';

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
  const styles = useStyles();
  return (
    <View style={[styles.base, align === 'start' ? styles.alignStart : styles.alignCenter, style]}>
      {children ?? (text ? <Text style={[styles.text, textStyle]}>{text}</Text> : null)}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  base: {
    minHeight: 44,
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 16,
    backgroundColor: t.primarySoft,
    justifyContent: 'center',
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  text: {
    color: t.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
}));
