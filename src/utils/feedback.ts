import {
  Alert,
  Platform,
  ToastAndroid,
  type AlertButton,
  type AlertOptions,
} from 'react-native';

/**
 * Themed replacement for `Alert.alert` / `ToastAndroid`.
 *
 * Usable from anywhere (components, hooks, contexts, plain modules): calls
 * are queued in this module-level store and rendered by `<DialogHost />` /
 * `<ToastHost />` (src/components/feedback), mounted once in App.tsx. While
 * no host is mounted, calls fall back to the native Alert / ToastAndroid so
 * nothing is lost.
 */

export type DialogVariant = 'success' | 'warning' | 'error' | 'info' | 'confirm';
export type ToastVariant = 'success' | 'warning' | 'error' | 'info';

export type AppAlertButton = AlertButton;

export type AppAlertOptions = AlertOptions & {
  /** Icon/tint of the dialog. Defaults from the buttons (see `inferVariant`). */
  variant?: DialogVariant;
};

export type DialogButton = {
  text: string;
  style: 'default' | 'cancel' | 'destructive';
  onPress?: AlertButton['onPress'];
};

export type DialogRequest = {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
  cancelable: boolean;
  onDismiss?: () => void;
  variant: DialogVariant;
};

export type AppToastOptions = {
  variant?: ToastVariant;
  /** Visible time in ms. Default 2500 (3500 for long messages). */
  duration?: number;
};

export type ToastRequest = {
  id: number;
  message: string;
  variant: ToastVariant;
  duration: number;
};

/** Matches Android's native Alert, which shows at most three buttons. */
export const MAX_DIALOG_BUTTONS = 3;
export const TOAST_DEFAULT_DURATION = 2500;
const TOAST_LONG_DURATION = 3500;
const TOAST_LONG_MESSAGE = 60;
/** Oldest pending toasts beyond this are dropped (current one is kept). */
export const MAX_TOAST_QUEUE = 4;

type Listener = () => void;

let nextId = 1;
let dialogQueue: DialogRequest[] = [];
let toastQueue: ToastRequest[] = [];
let dialogHosts = 0;
let toastHosts = 0;
const dialogListeners = new Set<Listener>();
const toastListeners = new Set<Listener>();

const emit = (listeners: Set<Listener>) => {
  listeners.forEach(l => l());
};

const inferVariant = (buttons: DialogButton[]): DialogVariant => {
  if (buttons.some(b => b.style === 'destructive')) {
    return 'warning';
  }
  return buttons.length > 1 ? 'confirm' : 'info';
};

const normalizeButtons = (buttons?: AlertButton[]): DialogButton[] => {
  const list = buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];
  return list.slice(0, MAX_DIALOG_BUTTONS).map(b => ({
    text: b.text ?? 'OK',
    style: b.style === 'cancel' || b.style === 'destructive' ? b.style : 'default',
    onPress: b.onPress,
  }));
};

const nativeAlert = (
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AppAlertOptions,
) => {
  let nativeOptions: AlertOptions | undefined;
  if (options) {
    nativeOptions = { ...options };
    delete (nativeOptions as AppAlertOptions).variant;
  }
  Alert.alert(title, message, buttons, nativeOptions);
};

const nativeToast = (message: string) => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
    return;
  }
  Alert.alert(message);
};

/**
 * Same signature and semantics as `Alert.alert(title, message?, buttons?,
 * options?)`. No buttons means a single "OK". A button press closes the
 * dialog and then calls its `onPress`. Android back presses the `cancel`
 * button if there is one, otherwise dismisses (calling `options.onDismiss`)
 * only when `options.cancelable` is true. Backdrop taps dismiss only when
 * `cancelable` is true. Dialogs are shown one at a time, in call order.
 */
export function appAlert(
  title: string,
  message?: string,
  buttons?: AppAlertButton[],
  options?: AppAlertOptions,
): void {
  if (dialogHosts === 0) {
    nativeAlert(title, message, buttons, options);
    return;
  }
  const normalized = normalizeButtons(buttons);
  dialogQueue = [
    ...dialogQueue,
    {
      id: nextId++,
      title,
      message,
      buttons: normalized,
      cancelable: options?.cancelable === true,
      onDismiss: options?.onDismiss,
      variant: options?.variant ?? inferVariant(normalized),
    },
  ];
  emit(dialogListeners);
}

/** Small top banner that auto-dismisses. Queued, one at a time. */
export function appToast(message: string, options?: AppToastOptions): void {
  if (toastHosts === 0) {
    nativeToast(message);
    return;
  }
  const request: ToastRequest = {
    id: nextId++,
    message,
    variant: options?.variant ?? 'info',
    duration:
      options?.duration ??
      (message.length > TOAST_LONG_MESSAGE ? TOAST_LONG_DURATION : TOAST_DEFAULT_DURATION),
  };
  const [visible, ...pending] = [...toastQueue, request];
  // Keep the toast on screen; drop the oldest pending ones beyond the cap.
  toastQueue = visible
    ? [visible, ...pending.slice(Math.max(0, pending.length - (MAX_TOAST_QUEUE - 1)))]
    : [];
  emit(toastListeners);
}

// ---------------------------------------------------------------- dialogs

export const getCurrentDialog = (): DialogRequest | null => dialogQueue[0] ?? null;

export const getPendingDialogCount = (): number => dialogQueue.length;

export function subscribeDialogs(listener: Listener): () => void {
  dialogListeners.add(listener);
  return () => {
    dialogListeners.delete(listener);
  };
}

const removeDialog = (id: number): DialogRequest | null => {
  const current = dialogQueue[0];
  if (!current || current.id !== id) {
    return null;
  }
  dialogQueue = dialogQueue.slice(1);
  emit(dialogListeners);
  return current;
};

/**
 * Closes dialog `id` and runs the button's onPress. Ignored when `id` is
 * not the visible dialog (guards against double taps).
 */
export function pressDialogButton(id: number, index: number): void {
  const current = dialogQueue[0];
  const button = current?.buttons[index];
  if (!current || current.id !== id || !button) {
    return;
  }
  removeDialog(id);
  button.onPress?.();
}

/** Closes dialog `id` without a button, calling `onDismiss`. */
export function dismissDialog(id: number): void {
  const removed = removeDialog(id);
  removed?.onDismiss?.();
}

/** Android back: the cancel button, else dismiss when cancelable. */
export function requestDialogBack(id: number): void {
  const current = dialogQueue[0];
  if (!current || current.id !== id) {
    return;
  }
  const cancelIndex = current.buttons.findIndex(b => b.style === 'cancel');
  if (cancelIndex >= 0) {
    pressDialogButton(id, cancelIndex);
    return;
  }
  if (current.cancelable) {
    dismissDialog(id);
  }
}

/** Backdrop tap: dismiss only when cancelable (like Android's native Alert). */
export function requestDialogBackdrop(id: number): void {
  const current = dialogQueue[0];
  if (current && current.id === id && current.cancelable) {
    dismissDialog(id);
  }
}

/**
 * Called by DialogHost on mount; returns the unregister function. If the
 * last host unmounts with dialogs still queued, they go to the native Alert.
 */
export function registerDialogHost(): () => void {
  dialogHosts += 1;
  let registered = true;
  return () => {
    if (!registered) {
      return;
    }
    registered = false;
    dialogHosts -= 1;
    if (dialogHosts === 0 && dialogQueue.length > 0) {
      const pending = dialogQueue;
      dialogQueue = [];
      emit(dialogListeners);
      pending.forEach(d =>
        Alert.alert(
          d.title,
          d.message,
          d.buttons.map(b => ({ text: b.text, style: b.style, onPress: b.onPress })),
          { cancelable: d.cancelable, onDismiss: d.onDismiss },
        ),
      );
    }
  };
}

// ----------------------------------------------------------------- toasts

export const getCurrentToast = (): ToastRequest | null => toastQueue[0] ?? null;

export const getPendingToastCount = (): number => toastQueue.length;

export function subscribeToasts(listener: Listener): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

/** Removes toast `id` (after its exit animation) and shows the next one. */
export function dismissToast(id: number): void {
  const index = toastQueue.findIndex(item => item.id === id);
  if (index < 0) {
    return;
  }
  toastQueue = toastQueue.filter(item => item.id !== id);
  emit(toastListeners);
}

/** Called by ToastHost on mount; returns the unregister function. */
export function registerToastHost(): () => void {
  toastHosts += 1;
  let registered = true;
  return () => {
    if (!registered) {
      return;
    }
    registered = false;
    toastHosts -= 1;
    if (toastHosts === 0 && toastQueue.length > 0) {
      toastQueue = [];
      emit(toastListeners);
    }
  };
}

/** Test helper: clears queues, hosts and listeners. */
export function __resetFeedbackForTests(): void {
  dialogQueue = [];
  toastQueue = [];
  dialogHosts = 0;
  toastHosts = 0;
  dialogListeners.clear();
  toastListeners.clear();
  nextId = 1;
}
