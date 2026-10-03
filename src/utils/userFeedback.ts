import { appAlert } from './feedback';

/**
 * Legacy helpers, now routed to the themed dialog (`appAlert`). Prefer
 * calling `appAlert` / `appToast` from ./feedback directly.
 */
export const showErrorAlert = (message: string, title = 'Something went wrong'): void => {
  appAlert(title, message, undefined, { variant: 'error' });
};

export const showInfoAlert = (message: string, title = 'Notice'): void => {
  appAlert(title, message, undefined, { variant: 'info' });
};
