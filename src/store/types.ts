export type DailyMetricHistory = Record<string, number>;

export type WaterEntry = {
  id: string;
  amount: number;
  timestamp: string;
};

export type GoalSettings = {
  stepGoal: number;
  waterGoal: number;
};

/** User-configurable UX preferences. Persisted in Firestore + AsyncStorage. */
export type AppPreferences = {
  /** Target body weight in kilograms (used by the Weight card on Home). */
  targetWeight: number;
  /** When false, the Streak card is hidden from the Home screen. */
  showStreak: boolean;
  /** Daily reminder notification. */
  reminderEnabled: boolean;
  /** Reminder time in 24h "HH:mm" format. */
  reminderTime: string;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  targetWeight: 72,
  showStreak: true,
  reminderEnabled: false,
  reminderTime: '09:00',
};

export type DailyHistoryEntry = {
  steps: number;
  water: number;
  waterEntries: WaterEntry[];
};

export type DailyLog = DailyHistoryEntry &
  GoalSettings & {
    date: string;
    userId?: string;
    updatedAt?: string;
  };

export type CombinedDailyHistory = Record<string, DailyHistoryEntry>;

export type HealthState = {
  steps: number;
  water: number;
  stepGoal: number;
  waterGoal: number;
  stepsHistory: DailyMetricHistory;
  waterHistory: DailyMetricHistory;
  waterEntriesByDate: Record<string, WaterEntry[]>;
  dailyLogs: Record<string, DailyLog>;
  lastTrackedDate: string;
  lastCloudSyncAt?: string;
  preferences: AppPreferences;

  setSteps: (value: number, dateKey?: string) => void;
  addWater: (ml: number, options?: { dateKey?: string; timestamp?: string }) => void;
  setGoals: (goals: Partial<GoalSettings>, dateKey?: string) => void;
  setPreferences: (patch: Partial<AppPreferences>) => void;
  hydrateDailyData: (
    payload: Partial<DailyLog>,
    options?: { dateKey?: string; mergeStrategy?: 'replace' | 'max' },
  ) => void;
  replaceTodayFromSnapshot: (snapshot: DailyLog, dateKey?: string) => void;
  resetDaily: (dateKey?: string) => void;
  checkAndHandleDayRollover: () => void;
  markCloudSync: (timestamp?: string) => void;
  clearStore: () => void;
};
