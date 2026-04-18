import React, { useEffect, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type ProgressBarProps = {
  progress: number; // 0–1
  height?: number;
  colors: [string, string];
  trackColor?: string;
  /** Applied to the outer track (e.g. maxWidth, alignSelf). */
  style?: StyleProp<ViewStyle>;
};

export function ProgressBar({ progress, height = 8, colors, trackColor, style }: ProgressBarProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const animWidth = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trackWidth > 0) {
      Animated.timing(animWidth, {
        toValue: Math.min(1, Math.max(0, progress)) * trackWidth,
        duration: 600,
        useNativeDriver: false,
      }).start();
    }
  }, [animWidth, progress, trackWidth]);

  const onLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: trackColor ?? theme.palette.surfaceMuted },
        style,
      ]}
      onLayout={onLayout}>
      <Animated.View style={[styles.fill, { width: animWidth }]}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: theme.palette.surfaceMuted,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
  },
});
