type ErrorLike = {
  code?: string;
  message?: string;
};

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

const messageFromCode = (code: string): string | null => {
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 8 characters.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/user-not-found':
      return 'No account found for this email.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network issue detected. Please check your internet and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'firestore/permission-denied':
      return 'You do not have access to this data.';
    case 'firestore/unavailable':
      return 'Service is temporarily unavailable. Please try again.';
    default:
      return null;
  }
};

const messageFromText = (rawMessage: string): string | null => {
  const message = rawMessage.toLowerCase();

  if (message.includes('permission-denied')) {
    return 'You do not have access to this data.';
  }
  if (message.includes('network') || message.includes('timed out')) {
    return 'Network issue detected. Please check your internet and try again.';
  }
  if (message.includes('google web client id') || message.includes('oauth') || message.includes('sha')) {
    return 'Google Sign-In is currently unavailable. Please try again later.';
  }
  if (message.includes('missing id token')) {
    return 'Google Sign-In could not be completed. Please try again.';
  }

  return null;
};

export const formatErrorMessage = (error: unknown): string => {
  if (!error) {
    return FALLBACK_MESSAGE;
  }

  if (typeof error === 'string') {
    return messageFromText(error) ?? FALLBACK_MESSAGE;
  }

  if (typeof error === 'object') {
    const typed = error as ErrorLike;
    if (typed.code) {
      return messageFromCode(String(typed.code)) ?? FALLBACK_MESSAGE;
    }
    if (typed.message) {
      return messageFromText(String(typed.message)) ?? FALLBACK_MESSAGE;
    }
  }

  return FALLBACK_MESSAGE;
};
