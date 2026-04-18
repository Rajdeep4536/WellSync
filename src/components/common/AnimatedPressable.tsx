import React from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

type AnimatedPressableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

export function AnimatedPressable({
  style,
  onPressIn,
  onPressOut,
  ...props
}: AnimatedPressableProps) {
  const scale = React.useRef(new Animated.Value(1)).current;
  const opacity = React.useRef(new Animated.Value(1)).current;

  const animateTo = (value: number) => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: value,
        damping: 18,
        stiffness: 340,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: value < 1 ? 0.96 : 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animatedStyle = {
    transform: [{ scale }],
    opacity,
  };

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        style={style}
        onPressIn={e => {
          animateTo(0.98);
          onPressIn?.(e);
        }}
        onPressOut={e => {
          animateTo(1);
          onPressOut?.(e);
        }}
        {...props}
      />
    </Animated.View>
  );
}
