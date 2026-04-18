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

const ROW_H = 52;

export type IntervalOption = {
  label: string;
  value: number;
};

type IntervalPickerProps = {
  visible: boolean;
  title: string;
  options: IntervalOption[];
  initialValue: number;
  onClose: () => void;
  onConfirm: (value: number) => void;
};

export function IntervalPicker({
  visible,
  title,
  options,
  initialValue,
  onClose,
  onConfirm,
}: IntervalPickerProps) {
  const initialIndex = useMemo(
    () => Math.max(0, options.findIndex(option => option.value === initialValue)),
    [initialValue, options],
  );
  const selectedIndexRef = useRef(initialIndex);

  const renderItem = ({ item }: ListRenderItemInfo<IntervalOption>) => (
    <View style={styles.item}>
      <Text style={styles.itemText}>{item.label}</Text>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.listWrap}>
            <View style={styles.highlight} />
            <FlatList
              data={options}
              keyExtractor={item => `${item.value}`}
              renderItem={renderItem}
              showsVerticalScrollIndicator={false}
              snapToInterval={ROW_H}
              decelerationRate="fast"
              getItemLayout={(_, index) => ({ length: ROW_H, offset: ROW_H * index, index })}
              contentContainerStyle={styles.pad}
              initialScrollIndex={initialIndex}
              onMomentumScrollEnd={e => {
                selectedIndexRef.current = Math.max(
                  0,
                  Math.min(options.length - 1, Math.round(e.nativeEvent.contentOffset.y / ROW_H)),
                );
              }}
            />
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelTxt}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.doneBtn}
              onPress={() => onConfirm(options[selectedIndexRef.current]!.value)}>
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
  listWrap: {
    height: ROW_H * 5,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1A1D22',
  },
  pad: {
    paddingVertical: ROW_H * 2,
  },
  item: {
    height: ROW_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    color: '#E5E7EB',
    fontSize: 30,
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
