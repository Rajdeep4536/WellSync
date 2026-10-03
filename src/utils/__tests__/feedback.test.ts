import { Alert, Platform, ToastAndroid } from 'react-native';

import {
  MAX_TOAST_QUEUE,
  TOAST_DEFAULT_DURATION,
  __resetFeedbackForTests,
  appAlert,
  appToast,
  dismissDialog,
  dismissToast,
  getCurrentDialog,
  getCurrentToast,
  getPendingDialogCount,
  getPendingToastCount,
  pressDialogButton,
  registerDialogHost,
  registerToastHost,
  requestDialogBack,
  requestDialogBackdrop,
  subscribeDialogs,
  subscribeToasts,
} from '../feedback';
import { showErrorAlert, showInfoAlert } from '../userFeedback';

const current = () => {
  const d = getCurrentDialog();
  if (!d) {
    throw new Error('expected a visible dialog');
  }
  return d;
};

describe('feedback store', () => {
  let alertSpy: jest.SpyInstance;
  let toastSpy: jest.SpyInstance;
  const originalOS = Platform.OS;

  beforeEach(() => {
    __resetFeedbackForTests();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    toastSpy = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  });

  afterEach(() => {
    alertSpy.mockRestore();
    toastSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  describe('fallback when no host is mounted', () => {
    it('appAlert forwards the exact arguments to the native Alert', () => {
      const onPress = jest.fn();
      const onDismiss = jest.fn();
      const buttons = [{ text: 'Not now', style: 'cancel' as const }, { text: 'Install', onPress }];
      appAlert('Install Health Connect', 'Needs HC', buttons, {
        cancelable: true,
        onDismiss,
        variant: 'info',
      });
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith('Install Health Connect', 'Needs HC', buttons, {
        cancelable: true,
        onDismiss,
      });
      expect(getCurrentDialog()).toBeNull();
    });

    it('appAlert without options passes undefined options', () => {
      appAlert('Title', 'Body');
      expect(alertSpy).toHaveBeenCalledWith('Title', 'Body', undefined, undefined);
    });

    it('appToast uses ToastAndroid on Android', () => {
      Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
      appToast('Water reminder disabled', { variant: 'success' });
      expect(toastSpy).toHaveBeenCalledWith('Water reminder disabled', ToastAndroid.SHORT);
      expect(getCurrentToast()).toBeNull();
    });

    it('appToast uses an Alert on iOS', () => {
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      appToast('Saved');
      expect(alertSpy).toHaveBeenCalledWith('Saved');
      expect(toastSpy).not.toHaveBeenCalled();
    });

    it('falls back again after the host unmounts, flushing queued dialogs to native', () => {
      const unregister = registerDialogHost();
      const onPress = jest.fn();
      appAlert('A', 'first');
      appAlert('B', 'second', [{ text: 'Go', style: 'destructive', onPress }]);
      expect(alertSpy).not.toHaveBeenCalled();
      unregister();
      expect(getCurrentDialog()).toBeNull();
      expect(alertSpy).toHaveBeenCalledTimes(2);
      expect(alertSpy.mock.calls[1][0]).toBe('B');
      expect(alertSpy.mock.calls[1][2]).toEqual([{ text: 'Go', style: 'destructive', onPress }]);
      unregister(); // idempotent
      appAlert('C');
      expect(alertSpy).toHaveBeenCalledTimes(3);
    });

    it('legacy showErrorAlert/showInfoAlert keep their (message, title) order', () => {
      showErrorAlert('Boom');
      showInfoAlert('Hi', 'Hello');
      expect(alertSpy).toHaveBeenNthCalledWith(1, 'Something went wrong', 'Boom', undefined, {});
      expect(alertSpy).toHaveBeenNthCalledWith(2, 'Hello', 'Hi', undefined, {});
    });
  });

  describe('dialogs with a host', () => {
    beforeEach(() => {
      registerDialogHost();
    });

    it('does not call the native Alert', () => {
      appAlert('Title', 'Message');
      expect(alertSpy).not.toHaveBeenCalled();
      expect(current().title).toBe('Title');
      expect(current().message).toBe('Message');
    });

    it('defaults to a single OK button and info variant', () => {
      appAlert('Notice');
      expect(current().buttons).toEqual([{ text: 'OK', style: 'default', onPress: undefined }]);
      expect(current().variant).toBe('info');
      expect(current().cancelable).toBe(false);
    });

    it('keeps labels, order and styles; caps at three buttons', () => {
      appAlert('T', 'M', [
        { text: 'One', style: 'cancel' },
        { text: 'Two' },
        { text: 'Three', style: 'destructive' },
        { text: 'Four' },
      ]);
      expect(current().buttons.map(b => [b.text, b.style])).toEqual([
        ['One', 'cancel'],
        ['Two', 'default'],
        ['Three', 'destructive'],
      ]);
    });

    it('infers variants and honours an explicit one', () => {
      appAlert('A', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Go' }]);
      expect(current().variant).toBe('confirm');
      dismissDialog(current().id);
      appAlert('B', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Del', style: 'destructive' }]);
      expect(current().variant).toBe('warning');
      dismissDialog(current().id);
      appAlert('C', undefined, undefined, { variant: 'success' });
      expect(current().variant).toBe('success');
    });

    it('queues dialogs and shows them one at a time in call order', () => {
      appAlert('First');
      appAlert('Second');
      appAlert('Third');
      expect(getPendingDialogCount()).toBe(3);
      expect(current().title).toBe('First');
      pressDialogButton(current().id, 0);
      expect(current().title).toBe('Second');
      pressDialogButton(current().id, 0);
      expect(current().title).toBe('Third');
      pressDialogButton(current().id, 0);
      expect(getCurrentDialog()).toBeNull();
    });

    it('closes the dialog before running the pressed button callback, once', () => {
      const seen: Array<string | null> = [];
      const install = jest.fn(() => {
        seen.push(getCurrentDialog()?.title ?? null);
      });
      const notNow = jest.fn();
      appAlert('Install Health Connect', 'msg', [
        { text: 'Not now', style: 'cancel', onPress: notNow },
        { text: 'Install', onPress: install },
      ]);
      const { id } = current();
      pressDialogButton(id, 1);
      pressDialogButton(id, 1); // double tap ignored
      expect(install).toHaveBeenCalledTimes(1);
      expect(notNow).not.toHaveBeenCalled();
      expect(seen).toEqual([null]);
    });

    it('ignores presses for a stale dialog id or a missing button', () => {
      const a = jest.fn();
      appAlert('A', undefined, [{ text: 'A', onPress: a }]);
      const first = current().id;
      pressDialogButton(first, 5);
      expect(current().id).toBe(first);
      pressDialogButton(first + 999, 0);
      expect(a).not.toHaveBeenCalled();
      expect(current().id).toBe(first);
    });

    it('supports async onPress handlers (fire and forget, like Alert)', async () => {
      const logout = jest.fn(() => Promise.resolve());
      appAlert('Log out?', 'msg', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: logout },
      ]);
      pressDialogButton(current().id, 1);
      await Promise.resolve();
      expect(logout).toHaveBeenCalledTimes(1);
      expect(getCurrentDialog()).toBeNull();
    });

    it('Android back presses the cancel button when there is one', () => {
      const cancel = jest.fn();
      const onDismiss = jest.fn();
      appAlert(
        'T',
        'M',
        [
          { text: 'Later', style: 'cancel', onPress: cancel },
          { text: 'Update', onPress: jest.fn() },
        ],
        { onDismiss },
      );
      requestDialogBack(current().id);
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(onDismiss).not.toHaveBeenCalled();
      expect(getCurrentDialog()).toBeNull();
    });

    it('Android back with no cancel button is ignored unless cancelable', () => {
      const ok = jest.fn();
      appAlert('Not cancelable', undefined, [{ text: 'OK', onPress: ok }]);
      requestDialogBack(current().id);
      expect(current().title).toBe('Not cancelable');
      expect(ok).not.toHaveBeenCalled();
    });

    it('Android back dismisses a cancelable dialog and calls onDismiss', () => {
      const ok = jest.fn();
      const onDismiss = jest.fn();
      appAlert('T', undefined, [{ text: 'OK', onPress: ok }], { cancelable: true, onDismiss });
      requestDialogBack(current().id);
      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(ok).not.toHaveBeenCalled();
      expect(getCurrentDialog()).toBeNull();
    });

    it('backdrop tap only dismisses cancelable dialogs and never presses cancel', () => {
      const cancel = jest.fn();
      appAlert('Locked', undefined, [{ text: 'Cancel', style: 'cancel', onPress: cancel }]);
      requestDialogBackdrop(current().id);
      expect(current().title).toBe('Locked');
      pressDialogButton(current().id, 0);

      const onDismiss = jest.fn();
      appAlert('Open', undefined, [{ text: 'Cancel', style: 'cancel', onPress: cancel }], {
        cancelable: true,
        onDismiss,
      });
      cancel.mockClear();
      requestDialogBackdrop(current().id);
      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(cancel).not.toHaveBeenCalled();
      expect(getCurrentDialog()).toBeNull();
    });

    it('notifies subscribers and stops after unsubscribe', () => {
      const listener = jest.fn();
      const unsubscribe = subscribeDialogs(listener);
      appAlert('A');
      expect(listener).toHaveBeenCalledTimes(1);
      pressDialogButton(current().id, 0);
      expect(listener).toHaveBeenCalledTimes(2);
      unsubscribe();
      appAlert('B');
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('returns a stable snapshot between changes', () => {
      appAlert('A');
      expect(getCurrentDialog()).toBe(getCurrentDialog());
    });
  });

  describe('toasts with a host', () => {
    beforeEach(() => {
      registerToastHost();
    });

    it('queues toasts and shows them in order', () => {
      appToast('one', { variant: 'success' });
      appToast('two');
      expect(toastSpy).not.toHaveBeenCalled();
      const first = getCurrentToast();
      expect(first).toMatchObject({ message: 'one', variant: 'success', duration: TOAST_DEFAULT_DURATION });
      dismissToast(first!.id);
      expect(getCurrentToast()).toMatchObject({ message: 'two', variant: 'info' });
    });

    it('gives long messages more time and honours an explicit duration', () => {
      appToast('Reminder saved. Allow notification permission to receive alerts.');
      expect(getCurrentToast()!.duration).toBeGreaterThan(TOAST_DEFAULT_DURATION);
      dismissToast(getCurrentToast()!.id);
      appToast('x', { duration: 900 });
      expect(getCurrentToast()!.duration).toBe(900);
    });

    it('caps the queue, keeping the visible toast and the newest pending ones', () => {
      for (let i = 1; i <= MAX_TOAST_QUEUE + 3; i += 1) {
        appToast(`t${i}`);
      }
      expect(getPendingToastCount()).toBe(MAX_TOAST_QUEUE);
      expect(getCurrentToast()!.message).toBe('t1');
      const seen: string[] = [];
      while (getCurrentToast()) {
        seen.push(getCurrentToast()!.message);
        dismissToast(getCurrentToast()!.id);
      }
      expect(seen[0]).toBe('t1');
      expect(seen[seen.length - 1]).toBe(`t${MAX_TOAST_QUEUE + 3}`);
    });

    it('dismissing an unknown id is a no-op and notifies nobody', () => {
      const listener = jest.fn();
      subscribeToasts(listener);
      dismissToast(12345);
      expect(listener).not.toHaveBeenCalled();
    });
  });
});
