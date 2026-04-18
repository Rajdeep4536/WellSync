import AsyncStorage from '@react-native-async-storage/async-storage';

export const storageService = {
  keys: {
    HEALTH_STORE: 'vital-track-store-v2',
    LAST_RESET_DATE: 'vt:last_reset_date',
    STEP_CACHE: 'vt:steps:daily-cache-v3',
    STEP_BASELINE: 'vt:steps:baseline-v2',
    GOOGLE_FIT_LAST_RESTORE_SYNC_AT: 'vt:google_fit:last_restore_sync_at',
    WATER_REMINDER_SCHEDULED_IDS: 'vt:water:scheduled_ids:v1',
    NOTIFICATION_SETTINGS: 'vt:notification:settings:v1',
  } as const,

  async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw) as T;
    } catch (error) {
      console.warn('[Storage] Failed to read key:', key, error);
      return fallback;
    }
  },

  async set(key: string, value: unknown): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn('[Storage] Failed to save key:', key, error);
    }
  },

  async merge<T extends object>(key: string, value: T): Promise<void> {
    try {
      const current = await this.get<Record<string, unknown>>(key, {});
      await this.set(key, { ...current, ...value });
    } catch (error) {
      console.warn('[Storage] Failed to merge key:', key, error);
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.warn('[Storage] Failed to remove key:', key, error);
    }
  },
};
