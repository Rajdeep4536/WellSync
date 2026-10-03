import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { firebaseConfig, hasValidGoogleWebClientId } from '../config/firebase';
import type { AuthUser } from '../types/authUser';
import { formatErrorMessage } from '../utils/errorMessages';

import {
  deleteUserFirestoreData,
  ensureGoogleUserRoot,
  writeEmailSignupUserRoot,
} from './firestoreService';

const isPasswordProvider = (user: FirebaseAuthTypes.User): boolean =>
  user.providerData.some(provider => provider.providerId === 'password');

export const mapFirebaseUser = (
  user: FirebaseAuthTypes.User | null,
): AuthUser | null => {
  if (!user) {
    return null;
  }

  return {
    uid: user.uid,
    name: user.displayName,
    email: user.email,
    emailVerified: !!user.emailVerified,
    isPasswordProvider: isPasswordProvider(user),
  };
};

export const getAuthErrorMessage = (error: unknown): string => {
  return formatErrorMessage(error);
};

export const initializeGoogleSignin = (): void => {
  if (!hasValidGoogleWebClientId()) {
    return;
  }

  GoogleSignin.configure({
    webClientId: firebaseConfig.googleWebClientId,
  });
};

export const signInWithGoogle = async (): Promise<AuthUser> => {
  if (!hasValidGoogleWebClientId()) {
    throw new Error('Google Sign-In is not available at this time.');
  }

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  const idToken = result.data?.idToken;

  if (!idToken) {
    throw new Error('Google Sign-In could not be completed. Please try again.');
  }

  const credential = auth.GoogleAuthProvider.credential(idToken);
  const userCredential = await auth().signInWithCredential(credential);
  const mappedUser = mapFirebaseUser(userCredential.user);

  if (!mappedUser) {
    throw new Error('Sign-in could not be completed. Please try again.');
  }

  await ensureGoogleUserRoot(mappedUser);
  return mappedUser;
};

export const signupWithEmail = async (
  email: string,
  password: string,
): Promise<AuthUser> => {
  const credential = await auth().createUserWithEmailAndPassword(email.trim(), password);
  await credential.user.sendEmailVerification();
  const mappedUser = mapFirebaseUser(credential.user);

  if (!mappedUser) {
    throw new Error('Signup failed.');
  }

  await writeEmailSignupUserRoot(mappedUser);
  return mappedUser;
};

export const sendPasswordReset = async (email: string): Promise<void> => {
  await auth().sendPasswordResetEmail(email.trim());
};

export const resendEmailVerification = async (): Promise<void> => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('No signed-in user to verify.');
  }

  await currentUser.sendEmailVerification();
};

export const loginWithEmail = async (
  email: string,
  password: string,
): Promise<AuthUser> => {
  const credential = await auth().signInWithEmailAndPassword(email.trim(), password);
  await credential.user.reload();
  const mappedUser = mapFirebaseUser(auth().currentUser);

  if (!mappedUser) {
    throw new Error('Login failed.');
  }

  return mappedUser;
};

export const reloadAndMapCurrentUser = async (): Promise<AuthUser | null> => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    return null;
  }

  await currentUser.reload();
  return mapFirebaseUser(auth().currentUser);
};

export const logout = async (): Promise<void> => {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Ignore Google SDK errors and clear Firebase session regardless.
  }

  await auth().signOut();
};

export const getCurrentUser = (): AuthUser | null =>
  mapFirebaseUser(auth().currentUser);

export const onAuthStateChanged = (
  callback: (user: AuthUser | null) => void,
): (() => void) =>
  auth().onAuthStateChanged(user => callback(mapFirebaseUser(user)));

export const reauthenticate = async (currentPassword?: string): Promise<void> => {
  const currentUser = auth().currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('No authenticated user found.');
  }

  const hasPasswordProvider = currentUser.providerData.some(p => p.providerId === 'password');
  if (hasPasswordProvider) {
    if (!currentPassword) {
      throw new Error('Current password is required.');
    }
    const credential = auth.EmailAuthProvider.credential(currentUser.email, currentPassword);
    await currentUser.reauthenticateWithCredential(credential);
    return;
  }

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  const idToken = result.data?.idToken;
  if (!idToken) {
    throw new Error('Google re-authentication failed.');
  }
  const credential = auth.GoogleAuthProvider.credential(idToken);
  await currentUser.reauthenticateWithCredential(credential);
};

export const changePassword = async (
  currentPassword: string,
  nextPassword: string,
): Promise<void> => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('No authenticated user found.');
  }
  await reauthenticate(currentPassword);
  await currentUser.updatePassword(nextPassword);
};

export const deleteAccount = async (currentPassword?: string): Promise<void> => {
  const currentUser = auth().currentUser;
  if (!currentUser) {
    throw new Error('No authenticated user found.');
  }
  const uid = currentUser.uid;
  await reauthenticate(currentPassword);
  await deleteUserFirestoreData(uid);
  await currentUser.delete();
};
