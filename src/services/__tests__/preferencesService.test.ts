jest.mock('@react-native-firebase/firestore', () => {
  const set = jest.fn(() => Promise.resolve());
  const doc = jest.fn(() => ({ collection: () => ({ doc: () => ({ set }) }), set }));
  const firestore: any = jest.fn(() => ({ collection: () => ({ doc }) }));
  firestore.FieldValue = { serverTimestamp: () => 'ts' };
  firestore.__set = set;
  return { __esModule: true, default: firestore };
});

import firestore from '@react-native-firebase/firestore';

import { normalizePreferences, savePreferences } from '../preferencesService';

describe('normalizePreferences stepLengthM', () => {
  it('defaults to 0.70 m when missing (older Firestore docs)', () => {
    expect(normalizePreferences({ targetWeight: 70 }).stepLengthM).toBe(0.7);
    expect(normalizePreferences(null).stepLengthM).toBe(0.7);
  });

  it('clamps to 0.40-1.20 and rounds to 2 decimals', () => {
    expect(normalizePreferences({ stepLengthM: 0.623 }).stepLengthM).toBe(0.62);
    expect(normalizePreferences({ stepLengthM: 3 }).stepLengthM).toBe(1.2);
    expect(normalizePreferences({ stepLengthM: 0.1 }).stepLengthM).toBe(0.4);
  });
});

describe('savePreferences', () => {
  it('writes only stepLengthM when that is the patch', async () => {
    await savePreferences('uid', { stepLengthM: 0.62 });
    const set = (firestore as any).__set as jest.Mock;
    expect(set).toHaveBeenCalledWith({ updatedAt: 'ts', stepLengthM: 0.62 }, { merge: true });
  });
});
