import { Platform } from 'react-native';
import dayjs from 'dayjs';

// Health Connect is Android-only. The package is `react-native-health-connect`.
// We intentionally require lazily so the app keeps working if the native module
// is missing (dev environment without a full rebuild, or not yet installed).

type Permission = { accessType: 'read' | 'write'; recordType: 'Steps' };

type TimeRangeFilter =
  | { operator: 'between'; startTime: string; endTime: string }
  | { operator: 'after'; startTime: string }
  | { operator: 'before'; endTime: string };

type HealthConnectModule = {
  initialize: () => Promise<boolean>;
  getSdkStatus?: () => Promise<number>;
  requestPermission: (permissions: Permission[]) => Promise<Permission[]>;
  getGrantedPermissions: () => Promise<Permission[]>;
  readRecords: (
    recordType: 'Steps',
    options: { timeRangeFilter: TimeRangeFilter; pageSize?: number },
  ) => Promise<{ records: Array<{ count: number; startTime: string; endTime: string }> }>;
  aggregateRecord?: (options: {
    recordType: 'Steps';
    timeRangeFilter: TimeRangeFilter;
  }) => Promise<{ COUNT_TOTAL?: number } | null>;
  openHealthConnectSettings?: () => Promise<void>;
};

const REQUIRED_PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'Steps' },
];

let cachedModule: HealthConnectModule | null | undefined;
let initPromise: Promise<boolean> | null = null;

const loadModule = (): HealthConnectModule | null => {
  if (Platform.OS !== 'android') {
    return null;
  }
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-health-connect') as HealthConnectModule;
    cachedModule = mod ?? null;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
};

export const isHealthConnectSupported = (): boolean => loadModule() !== null;

const initializeOnce = async (): Promise<boolean> => {
  const mod = loadModule();
  if (!mod) {
    return false;
  }
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const ok = await mod.initialize();
        return !!ok;
      } catch {
        return false;
      }
    })();
  }
  return initPromise;
};

export const ensureHealthConnectReady = async (): Promise<boolean> => {
  if (!(await initializeOnce())) {
    return false;
  }
  return true;
};

export const requestHealthConnectPermissions = async (): Promise<boolean> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return false;
  }
  try {
    const already = await mod.getGrantedPermissions();
    const hasRead = already.some(
      p => p.accessType === 'read' && p.recordType === 'Steps',
    );
    if (hasRead) {
      return true;
    }
    const granted = await mod.requestPermission(REQUIRED_PERMISSIONS);
    return granted.some(p => p.accessType === 'read' && p.recordType === 'Steps');
  } catch {
    return false;
  }
};

export const hasHealthConnectPermission = async (): Promise<boolean> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return false;
  }
  try {
    const granted = await mod.getGrantedPermissions();
    return granted.some(p => p.accessType === 'read' && p.recordType === 'Steps');
  } catch {
    return false;
  }
};

const sumStepRecords = (
  records: Array<{ count: number }>,
): number =>
  records.reduce((total, record) => {
    const count = Number(record?.count);
    if (!Number.isFinite(count) || count <= 0) {
      return total;
    }
    return total + Math.floor(count);
  }, 0);

export const getTodayStepsFromHealthConnect = async (): Promise<number | null> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return null;
  }
  if (!(await hasHealthConnectPermission())) {
    return null;
  }

  const startTime = dayjs().startOf('day').toISOString();
  const endTime = dayjs().toISOString();

  try {
    if (mod.aggregateRecord) {
      const aggregate = await mod.aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: { operator: 'between', startTime, endTime },
      });
      const total = Number(aggregate?.COUNT_TOTAL ?? 0);
      if (Number.isFinite(total)) {
        return Math.max(0, Math.floor(total));
      }
    }

    const { records } = await mod.readRecords('Steps', {
      timeRangeFilter: { operator: 'between', startTime, endTime },
    });
    return sumStepRecords(records ?? []);
  } catch {
    return null;
  }
};

export type HealthConnectDailySteps = Record<string, number>;

export const getHistoricalStepsFromHealthConnect = async (
  startDate: string,
  endDate: string,
): Promise<HealthConnectDailySteps | null> => {
  const mod = loadModule();
  if (!mod || !(await initializeOnce())) {
    return null;
  }
  if (!(await hasHealthConnectPermission())) {
    return null;
  }

  const startTime = dayjs(startDate).startOf('day').toISOString();
  const endTime = dayjs(endDate).endOf('day').toISOString();

  try {
    const { records } = await mod.readRecords('Steps', {
      timeRangeFilter: { operator: 'between', startTime, endTime },
      pageSize: 1000,
    });

    const byDate: HealthConnectDailySteps = {};
    for (const record of records ?? []) {
      const count = Number(record?.count);
      if (!Number.isFinite(count) || count <= 0) {
        continue;
      }
      const dateKey = dayjs(record.startTime).format('YYYY-MM-DD');
      byDate[dateKey] = (byDate[dateKey] ?? 0) + Math.floor(count);
    }
    return byDate;
  } catch {
    return null;
  }
};
