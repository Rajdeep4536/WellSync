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

  setSteps: (value: number, dateKey?: string) => void;
  addWater: (ml: number, options?: { dateKey?: string; timestamp?: string }) => void;
  setGoals: (goals: Partial<GoalSettings>, dateKey?: string) => void;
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
