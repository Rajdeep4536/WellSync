import { Droplets, Flame, Footprints } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Animated, Text, View } from 'react-native';

import { authTokens } from '../authTokens';
import { makeAuthStyles, useAuthTheme } from '../authTheme';
import { FadeInUp } from '../FadeInUp';
import { PoseKey } from './activityTimeline';
import { trackOf } from './useActivityClock';

const CHIPS = [
  { key: 'steps', Icon: Footprints, label: 'Daily steps' },
  { key: 'water', Icon: Droplets, label: 'Water' },
  { key: 'streaks', Icon: Flame, label: 'Streaks' },
] as const;

type ChipKey = (typeof CHIPS)[number]['key'];

const CHIP_KEY: Record<ChipKey, PoseKey> = {
  steps: 'chipSteps',
  water: 'chipWater',
  streaks: 'chipStreak',
};


/**
 * The Welcome feature chips. With `highlight`, each chip lights up while the
 * hero plays its matching scene (same clock as ActivityHero).
 */
export const ActivityChips = memo(function ActivityChips({
  clock,
  highlight,
}: {
  clock: Animated.Value;
  highlight: boolean;
}) {
  const a = useAuthTheme();
  const styles = useStyles();
  const glow = useMemo(
    () =>
      highlight
        ? {
            steps: trackOf(clock, CHIP_KEY.steps),
            water: trackOf(clock, CHIP_KEY.water),
            streaks: trackOf(clock, CHIP_KEY.streaks),
          }
        : null,
    [clock, highlight],
  );

  return (
    <View
      style={styles.chipsRow}
      accessible
      accessibilityLabel="Track steps, water, and streaks"
    >
      {CHIPS.map(({ key, Icon, label }, index) => (
        <FadeInUp key={key} delay={180 + index * authTokens.motion.stagger}>
          <View style={styles.chip}>
            {glow ? (
              <Animated.View
                collapsable={false}
                pointerEvents="none"
                style={[
                  styles.glow,
                  {
                    borderColor: a.chipTint[key].border,
                    backgroundColor: a.chipTint[key].bg,
                    opacity: glow[key],
                  },
                ]}
              />
            ) : null}
            <Icon size={16} color={a.chipIcon[key]} />
            <Text
              style={styles.chipText}
              maxFontSizeMultiplier={authTokens.fontCap.body}
            >
              {label}
            </Text>
          </View>
        </FadeInUp>
      ))}
    </View>
  );
});

const useStyles = makeAuthStyles(a => ({
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: authTokens.radius.pill,
    backgroundColor: a.chipBg,
    borderWidth: 1,
    borderColor: a.chipBorder,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: a.chipText,
  },
  glow: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: authTokens.radius.pill,
    borderWidth: 1,
  },
}));
