import React, { useMemo, useRef } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';

import { theme } from '../../../theme';

const ROW_H = 44;

type TimeWheelPickerProps = {
  visible: boolean;
  title: string;
  initialTime: string; // HH:mm
  onClose: () => void;
  onConfirm: (time: string) => void;
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 15, 30, 45];

const parse = (time: string) => {
  const [hRaw, mRaw] = time.split(':');
  return {
    hour: Number(hRaw) || 0,
    minute: Number(mRaw) || 0,
  };
};

const fmt = (hour: number, minute: number) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

export function TimeWheelPicker({
  visible,
  title,
  initialTime,
  onClose,
  onConfirm,
}: TimeWheelPickerProps) {
  const initial = useMemo(() => parse(initialTime), [initialTime]);
  const selectedHourRef = useRef(initial.hour);
  const selectedMinuteRef = useRef(initial.minute);

  const renderHour = ({ item }: ListRenderItemInfo<number>) => (
    <View style={styles.item}>
      <Text style={styles.itemText}>{String(item).padStart(2, '0')}</Text>
    </View>
  );
  const renderMinute = ({ item }: ListRenderItemInfo<number>) => (
    <View style={styles.item}>
      <Text style={styles.itemText}>{String(item).padStart(2, '0')}</Text>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.wheelWrap}>
            <View style={styles.highlight} />
            <FlatList
              data={HOURS}
              keyExtractor={item => `h-${item}`}
              renderItem={renderHour}
              showsVerticalScrollIndicator={false}
              snapToInterval={ROW_H}
              decelerationRate="fast"
              getItemLayout={(_, index) => ({ length: ROW_H, offset: ROW_H * index, index })}
              contentContainerStyle={styles.wheelPad}
              initialScrollIndex={Math.max(0, Math.min(23, initial.hour))}
              onMomentumScrollEnd={e => {
                const index = Math.round(e.nativeEvent.contentOffset.y / ROW_H);
                selectedHourRef.current = Math.max(0, Math.min(23, index));
              }}
              style={styles.col}
            />
            <FlatList
              data={MINUTES}
              keyExtractor={item => `m-${item}`}
              renderItem={renderMinute}
              showsVerticalScrollIndicator={false}
              snapToInterval={ROW_H}
              decelerationRate="fast"
              getItemLayout={(_, index) => ({ length: ROW_H, offset: ROW_H * index, index })}
              contentContainerStyle={styles.wheelPad}
              initialScrollIndex={MINUTES.indexOf(initial.minute >= 45 ? 45 : initial.minute >= 30 ? 30 : initial.minute >= 15 ? 15 : 0)}
              onMomentumScrollEnd={e => {
                const index = Math.round(e.nativeEvent.contentOffset.y / ROW_H);
                selectedMinuteRef.current = MINUTES[Math.max(0, Math.min(MINUTES.length - 1, index))]!;
              }}
              style={styles.col}
            />
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelTxt}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.doneBtn}
              onPress={() => onConfirm(fmt(selectedHourRef.current, selectedMinuteRef.current))}>
              <Text style={styles.doneTxt}>Done</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#22252B',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 14,
    gap: 12,
  },
  title: {
    color: theme.palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  wheelWrap: {
    height: ROW_H * 5,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1A1D22',
  },
  col: {
    flex: 1,
  },
  wheelPad: {
    paddingVertical: ROW_H * 2,
  },
  item: {
    height: ROW_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    color: '#E5E7EB',
    fontSize: 28,
    fontWeight: '700',
  },
  highlight: {
    position: 'absolute',
    left: 10,
    right: 10,
    top: ROW_H * 2,
    height: ROW_H,
    borderRadius: 12,
    backgroundColor: '#3B3F48',
    zIndex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#30343B',
  },
  doneBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF6A3B',
  },
  cancelTxt: {
    color: '#D1D5DB',
    fontWeight: '700',
  },
  doneTxt: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
