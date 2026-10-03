import React from 'react';

import { DialogHost } from './DialogHost';
import { ToastHost } from './ToastHost';

/**
 * Mount once, inside ThemeProvider + SafeAreaProvider, after the app content
 * so the toast overlay paints above every screen (incl. Splash).
 */
export function FeedbackHosts() {
  return (
    <>
      <ToastHost />
      <DialogHost />
    </>
  );
}
