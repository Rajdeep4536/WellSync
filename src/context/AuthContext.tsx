import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

import {
  getAuthErrorMessage,
  getCurrentUser,
  initializeGoogleSignin,
  loginWithEmail as firebaseLoginWithEmail,
  logout as firebaseLogout,
  onAuthStateChanged,
  resendEmailVerification,
  reloadAndMapCurrentUser,
  signInWithGoogle,
  signupWithEmail as firebaseSignupWithEmail,
} from '../services/authService';
import { ensureUserProfile } from '../services/firestoreService';
import { resetFunNudges } from '../services/nudgeService';
import {
  isBackgroundStepTrackingEnabled,
  requestNotificationPermission,
  startBackgroundStepTracking,
  stopBackgroundStepTracking,
} from '../services/stepService';
import { useHealthStore } from '../store/useHealthStore';
import type { AuthUser } from '../types/authUser';
import { appAlert } from '../utils/feedback';

export type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  /** True when the user may open the main app (verified, or non–email-password session). */
  isAuthenticated: boolean;
  isAuthReady: boolean;
  /** Email/password account that has not verified yet */
  requiresEmailVerification: boolean;
  error: string | null;
  setError: (message: string | null) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Reload Firebase user; returns true if `emailVerified` is now true. */
  confirmEmailVerified: () => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const didShowGoogleUnavailableRef = useRef(false);
  const didPromptNotificationRef = useRef(false);
  const syncedProfileUidRef = useRef<string | null>(null);

  useEffect(() => {
    initializeGoogleSignin();
    setUser(getCurrentUser());

    const unsubscribe = onAuthStateChanged(nextUser => {
      setUser(nextUser);
      setIsAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const requiresEmailVerification = useMemo(
    () => !!user && user.isPasswordProvider && !user.emailVerified,
    [user],
  );

  const isAuthenticated = useMemo(
    () => !!user && !requiresEmailVerification,
    [requiresEmailVerification, user],
  );

  useEffect(() => {
    let mounted = true;
    if (!isAuthReady) {
      return () => {
        mounted = false;
      };
    }

    if (isAuthenticated) {
      if (Platform.OS === 'android' && !didPromptNotificationRef.current) {
        didPromptNotificationRef.current = true;
        requestNotificationPermission().catch(() => {});
      }

      isBackgroundStepTrackingEnabled()
        .then(enabled => {
          if (mounted && enabled) {
            startBackgroundStepTracking().catch(() => {});
          }
        })
        .catch(() => {});
    } else {
      didPromptNotificationRef.current = false;
      stopBackgroundStepTracking().catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [isAuthReady, isAuthenticated]);

  // Re-create the user/profile docs on every app start, not only at sign-in, so a
  // restored session whose profile is missing (e.g. after a failed write) heals itself.
  useEffect(() => {
    if (!isAuthReady || !isAuthenticated || !user) {
      if (!user) {
        syncedProfileUidRef.current = null;
      }
      return;
    }
    if (syncedProfileUidRef.current === user.uid) {
      return;
    }
    syncedProfileUidRef.current = user.uid;
    ensureUserProfile(user).catch(e =>
      console.warn('[Auth] Non-blocking profile sync failed:', e),
    );
  }, [isAuthReady, isAuthenticated, user]);

  const loginWithGoogle = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      const next = getCurrentUser();
      if (next) {
        ensureUserProfile(next).catch(e =>
          console.warn('[Auth] Non-blocking profile sync failed:', e),
        );
      }
    } catch (err) {
      const message = getAuthErrorMessage(err);
      setError(message);
      if (
        message === 'Google Sign-In is currently unavailable. Please try again later.' &&
        !didShowGoogleUnavailableRef.current
      ) {
        didShowGoogleUnavailableRef.current = true;
        appAlert('Google Sign-In Unavailable', message, undefined, { variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      await firebaseLoginWithEmail(email, password);
      const next = getCurrentUser();
      if (next) {
        ensureUserProfile(next).catch(e =>
          console.warn('[Auth] Non-blocking profile sync failed:', e),
        );
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const signupWithEmail = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      await firebaseSignupWithEmail(email, password);
      const next = getCurrentUser();
      if (next) {
        ensureUserProfile(next).catch(e =>
          console.warn('[Auth] Non-blocking profile sync failed:', e),
        );
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await stopBackgroundStepTracking();
      await resetFunNudges().catch(() => {});
      await firebaseLogout();
      // Clear health data so next user doesn't see stale state
      useHealthStore.getState().clearStore();
      setUser(null);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const confirmEmailVerified = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await reloadAndMapCurrentUser();
      if (next?.emailVerified) {
        setUser(next);
        ensureUserProfile(next).catch(e =>
          console.warn('[Auth] Non-blocking profile sync failed:', e),
        );
        return true;
      }
      setError('Email not verified yet. Check your inbox and spam folder.');
      return false;
    } catch (err) {
      setError(getAuthErrorMessage(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await resendEmailVerification();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated,
      isAuthReady,
      requiresEmailVerification,
      error,
      setError,
      loginWithGoogle,
      loginWithEmail,
      signupWithEmail,
      logout,
      confirmEmailVerified,
      resendVerificationEmail,
    }),
    [
      confirmEmailVerified,
      error,
      isAuthReady,
      isAuthenticated,
      loading,
      loginWithEmail,
      loginWithGoogle,
      logout,
      requiresEmailVerification,
      resendVerificationEmail,
      signupWithEmail,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
