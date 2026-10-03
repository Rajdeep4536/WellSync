import React, { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { theme } from '../../../theme';
import { HIP, PoseKey, SH_L, TH_L } from './activityTimeline';
import { Capsule, Joint } from './Joint';
import { Track } from './useActivityClock';

export type FigureTracks = Record<PoseKey, Track>;

const FRONT = '#FFFFFF';
const BACK = '#C3D0FF';
const BAND = '#E0262A';
const SHOE_NEAR = '#E0262A';
const SHOE_FAR = '#B81800';

const GLASS_H = 20;
const WATER_H = 14;

function Leg({
  dx,
  color,
  shoe,
  th,
  sh,
  ft,
}: {
  dx: number;
  color: string;
  shoe: string;
  th: Track;
  sh: Track;
  ft: Track;
}) {
  return (
    <Joint x={dx} y={0} rotate={th}>
      <Capsule w={10} L={TH_L} color={color} />
      <Joint x={0} y={TH_L} rotate={sh}>
        <Capsule w={9} L={SH_L} color={color} />
        <Joint x={0} y={SH_L} rotate={ft}>
          <View style={[styles.shoe, { backgroundColor: shoe }]} />
        </Joint>
      </Joint>
    </Joint>
  );
}

/** Jointed runner rig. Pivot of the root is the hip at HIP in the 232x208 box. */
export const ActivityFigure = memo(function ActivityFigure({
  tracks: k,
}: {
  tracks: FigureTracks;
}) {
  return (
    <Joint x={HIP.x - 1} y={HIP.y - 1} translateY={k.rootY}>
      <Leg
        dx={-2}
        color={BACK}
        shoe={SHOE_FAR}
        th={k.thB}
        sh={k.shB}
        ft={k.ftB}
      />
      <Leg
        dx={2}
        color={FRONT}
        shoe={SHOE_NEAR}
        th={k.thF}
        sh={k.shF}
        ft={k.ftF}
      />
      <Joint x={0} y={0} rotate={k.torso}>
        {/* Far arm */}
        <Joint x={-1} y={-40} rotate={k.uaB}>
          <Capsule w={7} L={22} color={BACK} />
          <Joint x={0} y={22} rotate={k.faB}>
            <Capsule w={7} L={20} color={BACK} />
            <Joint x={0} y={20}>
              <View style={[styles.hand, styles.handBack]} />
            </Joint>
          </Joint>
        </Joint>
        <View style={styles.torso} />
        <Joint x={0} y={-46} rotate={k.head}>
          <View style={styles.head}>
            <View style={styles.headband} />
            <View style={styles.eye} />
          </View>
        </Joint>
        {/* Near arm, holding the glass */}
        <Joint x={1} y={-40} rotate={k.uaF}>
          <Capsule w={7} L={22} color={FRONT} />
          <Joint x={0} y={22} rotate={k.faF}>
            <Capsule w={7} L={20} color={FRONT} />
            <Joint x={0} y={20}>
              <Joint x={0} y={0} rotate={k.glassLocal} opacity={k.glassOp}>
                <View style={styles.glass}>
                  <Animated.View
                    collapsable={false}
                    style={[
                      styles.water,
                      {
                        transform: [
                          { translateY: WATER_H / 2 },
                          { scaleY: k.water },
                          { translateY: -WATER_H / 2 },
                        ],
                      },
                    ]}
                  >
                    <View style={styles.sheen} />
                  </Animated.View>
                </View>
              </Joint>
              <View style={[styles.hand, styles.handFront]} />
            </Joint>
          </Joint>
        </Joint>
      </Joint>
    </Joint>
  );
});

const styles = StyleSheet.create({
  shoe: {
    position: 'absolute',
    left: 1 - 4,
    top: 1 - 3.5,
    width: 15,
    height: 7,
    borderRadius: 3.5,
  },
  hand: {
    position: 'absolute',
    left: 1 - 4,
    top: 1 - 4,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  handBack: {
    backgroundColor: BACK,
  },
  handFront: {
    backgroundColor: FRONT,
  },
  torso: {
    position: 'absolute',
    left: 1 - 7,
    top: 1 - 46,
    width: 14,
    height: 50,
    borderRadius: 7,
    backgroundColor: FRONT,
  },
  head: {
    position: 'absolute',
    left: 1 - 11,
    top: 1 - 24,
    width: 22,
    height: 22,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: FRONT,
  },
  headband: {
    position: 'absolute',
    top: 5,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: BAND,
  },
  eye: {
    position: 'absolute',
    left: 14,
    top: 11,
    width: 3.5,
    height: 3.5,
    borderRadius: 1.75,
    backgroundColor: '#161EA8',
  },
  glass: {
    position: 'absolute',
    left: 1 - 2,
    top: 1 - 14,
    width: 14,
    height: GLASS_H,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderTopLeftRadius: 1.5,
    borderTopRightRadius: 1.5,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    overflow: 'hidden',
  },
  water: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: WATER_H,
    backgroundColor: theme.palette.cyan,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});
