import React from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import { theme } from '../../theme';

type NotificationProgressBarProps = {
  /** 0..1 */
  progress: number;
  height?: number;
};

export function ProgressBar({
  progress,
  height = 7,
}: NotificationProgressBarProps) {
  const safe = Math.max(0, Math.min(1, progress));

  return (
    <View style={[styles.track, { height }]}>
      <View style={[styles.fillWrap, { width: `${safe * 100}%`, height }]}>
        <LinearGradient
          colors={['#2E6BFF', '#00D2EF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { height }]}
        />
      </View>
    </View>
  );
}

// Backwards-compatible name.
export { ProgressBar as NotificationProgressBar };

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.06)',
    overflow: 'hidden',
  },
  fillWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    borderRadius: 999,
  },
});

