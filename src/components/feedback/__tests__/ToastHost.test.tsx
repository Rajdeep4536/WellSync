import React from 'react';
import { Text, ToastAndroid } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  __resetFeedbackForTests,
  appToast,
  getCurrentToast,
  getPendingToastCount,
} from '../../../utils/feedback';
import { ToastHost } from '../ToastHost';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy({}, { get: () => View });
});

describe('ToastHost', () => {
  beforeEach(() => {
    __resetFeedbackForTests();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows queued toasts one at a time, auto-dismisses, and supports tap to dismiss', async () => {
    const toastSpy = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 400, height: 800 },
            insets: { top: 24, left: 0, right: 0, bottom: 0 },
          }}>
          <ToastHost />
        </SafeAreaProvider>,
      );
    });
    await act(async () => {
      appToast('Password updated successfully.', { variant: 'success' });
      appToast('Water reminder disabled');
    });
    expect(toastSpy).not.toHaveBeenCalled();
    const messages = () => tree.root.findAllByType(Text).map(n => n.props.children);
    expect(messages()).toEqual(['Password updated successfully.']);

    // Auto-dismiss after the duration + exit animation.
    await act(async () => {
      jest.advanceTimersByTime(2500 + 600);
    });
    expect(getCurrentToast()?.message).toBe('Water reminder disabled');
    expect(messages()).toEqual(['Water reminder disabled']);

    // Tap to dismiss.
    const [pill] = tree.root.findAll(
      n => n.props.accessibilityLabel === 'Water reminder disabled' && typeof n.props.onPress === 'function',
    );
    await act(async () => {
      pill!.props.onPress();
      jest.advanceTimersByTime(600);
    });
    expect(getPendingToastCount()).toBe(0);
    expect(messages()).toEqual([]);

    await act(async () => {
      tree.unmount();
    });
    toastSpy.mockRestore();
  });
});
