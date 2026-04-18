import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '../context/AuthContext';
import {
  getWaterReminderSettings,
  listenToWaterReminderSettings,
  saveWaterReminderSettings,
  type WaterReminderSettings,
} from '../services/firestoreService';
import {
  DEFAULT_WATER_REMINDER_SETTINGS,
  normalizeWaterReminderSettings,
  scheduleReminders,
} from '../services/waterReminderService';

type UseWaterReminderResult = {
  settings: WaterReminderSettings;
  loading: boolean;
  saving: boolean;
  setDraft: (patch: Partial<WaterReminderSettings>) => void;
  save: () => Promise<{ scheduledCount: number }>;
  updateAndSave: (
    patch: Partial<WaterReminderSettings>,
  ) => Promise<{ scheduledCount: number; settings: WaterReminderSettings }>;
  reload: () => Promise<void>;
};

const settingsKey = (settings: Partial<WaterReminderSettings>): string =>
  JSON.stringify({
    enabled: !!settings.enabled,
    interval: settings.interval,
    startTime: settings.startTime,
    endTime: settings.endTime,
  });

export const useWaterReminder = (): UseWaterReminderResult => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.uid ?? '' : '';
  const [settings, setSettings] = useState<WaterReminderSettings>(DEFAULT_WATER_REMINDER_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const lastAppliedRef = useRef(settingsKey(DEFAULT_WATER_REMINDER_SETTINGS));
  const settingsRef = useRef(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const applySettings = useCallback((payload: Partial<WaterReminderSettings> | null) => {
    const normalized = normalizeWaterReminderSettings(payload ?? DEFAULT_WATER_REMINDER_SETTINGS);
    setSettings(normalized);
    lastAppliedRef.current = settingsKey(normalized);
  }, []);

  const reload = useCallback(async () => {
    if (!userId) {
      applySettings(DEFAULT_WATER_REMINDER_SETTINGS);
      return;
    }
    setLoading(true);
    try {
      const remote = await getWaterReminderSettings(userId);
      applySettings(remote ?? DEFAULT_WATER_REMINDER_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, [applySettings, userId]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  useEffect(() => {
    if (!userId) {
      return;
    }
    const unsubscribe = listenToWaterReminderSettings(userId, next => {
      const normalized = normalizeWaterReminderSettings(next ?? DEFAULT_WATER_REMINDER_SETTINGS);
      const nextKey = settingsKey(normalized);
      if (nextKey === lastAppliedRef.current) {
        return;
      }
      setSettings(normalized);
      lastAppliedRef.current = nextKey;
      scheduleReminders(normalized).catch(() => {});
    });
    return unsubscribe;
  }, [userId]);

  const setDraft = useCallback((patch: Partial<WaterReminderSettings>) => {
    setSettings(previous => normalizeWaterReminderSettings({ ...previous, ...patch }));
  }, []);

  const save = useCallback(async (): Promise<{ scheduledCount: number }> => {
    if (!userId) {
      return { scheduledCount: 0 };
    }
    setSaving(true);
    try {
      const normalized = normalizeWaterReminderSettings(settings);
      await saveWaterReminderSettings(userId, normalized);
      lastAppliedRef.current = settingsKey(normalized);
      const result = await scheduleReminders(normalized);
      return { scheduledCount: result.scheduledCount };
    } finally {
      setSaving(false);
    }
  }, [settings, userId]);

  const updateAndSave = useCallback(
    async (
      patch: Partial<WaterReminderSettings>,
    ): Promise<{ scheduledCount: number; settings: WaterReminderSettings }> => {
      const nextSettings = normalizeWaterReminderSettings({ ...settingsRef.current, ...patch });
      setSettings(nextSettings);
      settingsRef.current = nextSettings;

      if (!userId) {
        return { scheduledCount: 0, settings: nextSettings };
      }

      setSaving(true);
      try {
        await saveWaterReminderSettings(userId, nextSettings);
        lastAppliedRef.current = settingsKey(nextSettings);
        const result = await scheduleReminders(nextSettings);
        return { scheduledCount: result.scheduledCount, settings: nextSettings };
      } finally {
        setSaving(false);
      }
    },
    [userId],
  );

  return useMemo(
    () => ({
      settings,
      loading,
      saving,
      setDraft,
      save,
      updateAndSave,
      reload,
    }),
    [loading, reload, save, saving, setDraft, settings, updateAndSave],
  );
};
