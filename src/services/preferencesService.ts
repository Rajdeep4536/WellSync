/**
 * Persisted UX preferences for the Settings screen:
 *   - targetWeight    (displayed on Home Weight card)
 *   - showStreak      (hides / shows the Streak card on Home)
 *   - reminderEnabled + reminderTime (daily reminder notification)
 *   - stepLengthM     (metres; steps -> distance on Home / Trends / Reports)
 *
 * Firestore path: users/{uid}/preferences/main
 *
 * Reads are tolerant: any missing/invalid field falls back to DEFAULT_PREFERENCES,
 * so an older Firestore doc with a subset of fields keeps working.
 */

import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

import type { AppPreferences } from '../store/types';
import { DEFAULT_PREFERENCES } from '../store/types';
import { clampStepLength } from '../utils/health';

type StoredPreferences = Partial<AppPreferences> & {
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
};

const userRootRef = (userId: string) => firestore().collection('users').doc(userId);
const prefsRef = (userId: string) =>
  userRootRef(userId).collection('preferences').doc('main');

const normalizeTime = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const [hourRaw, minuteRaw] = value.split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return fallback;
  const h = Math.max(0, Math.min(23, Math.round(hour)));
  const m = Math.max(0, Math.min(59, Math.round(minute)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const normalizePreferences = (input?: Partial<AppPreferences> | null): AppPreferences => ({
  targetWeight:
    typeof input?.targetWeight === 'number' && Number.isFinite(input.targetWeight)
      ? Math.max(30, Math.min(250, Math.round(input.targetWeight * 10) / 10))
      : DEFAULT_PREFERENCES.targetWeight,
  showStreak:
    typeof input?.showStreak === 'boolean'
      ? input.showStreak
      : DEFAULT_PREFERENCES.showStreak,
  reminderEnabled:
    typeof input?.reminderEnabled === 'boolean'
      ? input.reminderEnabled
      : DEFAULT_PREFERENCES.reminderEnabled,
  reminderTime: normalizeTime(input?.reminderTime, DEFAULT_PREFERENCES.reminderTime),
  stepLengthM: clampStepLength(input?.stepLengthM),
});

export const loadPreferences = async (
  userId: string,
): Promise<AppPreferences | null> => {
  if (!userId) return null;
  try {
    const snapshot = await prefsRef(userId).get();
    if (!snapshot.exists()) return null;
    const data = snapshot.data() as StoredPreferences | undefined;
    return normalizePreferences(data);
  } catch {
    // permission-denied / offline — caller falls back to local store.
    return null;
  }
};

export const savePreferences = async (
  userId: string,
  patch: Partial<AppPreferences>,
): Promise<void> => {
  if (!userId) return;
  const clean = normalizePreferences(patch);
  // Only write the fields that were actually provided, so partial updates stay
  // partial server-side (merge: true handles the rest).
  const payload: Record<string, unknown> = {
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
  if (patch.targetWeight !== undefined) payload.targetWeight = clean.targetWeight;
  if (patch.showStreak !== undefined) payload.showStreak = clean.showStreak;
  if (patch.reminderEnabled !== undefined) payload.reminderEnabled = clean.reminderEnabled;
  if (patch.reminderTime !== undefined) payload.reminderTime = clean.reminderTime;
  if (patch.stepLengthM !== undefined) payload.stepLengthM = clean.stepLengthM;

  try {
    await prefsRef(userId).set(payload, { merge: true });
  } catch {
    // Silent failure — local store is still updated; we just couldn't persist.
  }
};
