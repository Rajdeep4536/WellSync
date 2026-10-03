import React from 'react';
import { Alert, Modal, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { __resetFeedbackForTests, appAlert, getCurrentDialog } from '../../../utils/feedback';
import { DialogHost } from '../DialogHost';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-linear-gradient', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View };
});
jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy({}, { get: () => View });
});

describe('DialogHost', () => {
  beforeEach(() => {
    __resetFeedbackForTests();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('registers on mount, renders the queued dialog and runs button callbacks', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(<DialogHost />);
    });
    const onLogout = jest.fn();
    await act(async () => {
      appAlert('Log out?', 'You will need to sign in again to access your data.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: onLogout },
      ]);
    });
    expect(alertSpy).not.toHaveBeenCalled();
    expect(tree.root.findByType(Modal).props.visible).toBe(true);
    const texts = tree.root.findAllByType(Text).map(n => n.props.children);
    expect(texts).toEqual(
      expect.arrayContaining(['Log out?', 'You will need to sign in again to access your data.', 'Cancel', 'Log out']),
    );
    const [logoutButton] = tree.root.findAll(
      n => n.props.accessibilityLabel === 'Log out' && typeof n.props.onPress === 'function',
    );
    await act(async () => {
      logoutButton!.props.onPress();
    });
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(getCurrentDialog()).toBeNull();
    expect(tree.root.findByType(Modal).props.visible).toBe(false);

    // Android back -> cancel button.
    const onCancel = jest.fn();
    await act(async () => {
      appAlert('Update Health Connect', 'msg', [
        { text: 'Later', style: 'cancel', onPress: onCancel },
        { text: 'Update' },
      ]);
    });
    await act(async () => {
      tree.root.findByType(Modal).props.onRequestClose();
    });
    expect(onCancel).toHaveBeenCalledTimes(1);

    // Unmount -> falls back to native.
    await act(async () => {
      tree.unmount();
    });
    appAlert('After');
    expect(alertSpy).toHaveBeenCalledWith('After', undefined, undefined, undefined);
    alertSpy.mockRestore();
  });
});
