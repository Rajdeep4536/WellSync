import dayjs from 'dayjs';

/** Returns today's date as YYYY-MM-DD */
export const getTodayKey = (): string => dayjs().format('YYYY-MM-DD');

/** Returns true if the stored date is from a previous day */
export const isNewDay = (lastDate: string): boolean =>
  lastDate !== getTodayKey();

/** Returns the last N day keys as YYYY-MM-DD, oldest first */
export const getLastNDaysKeys = (n: number): string[] =>
  Array.from({ length: n }, (_, i) =>
    dayjs()
      .subtract(n - 1 - i, 'day')
      .format('YYYY-MM-DD'),
  );

/** Returns the single-character label for a date (M, T, W, etc.) */
export const toDayLabel = (date: string): string =>
  dayjs(date).format('dd').charAt(0);

/** Returns a human-readable date string e.g. "Mon, Apr 10" */
export const toDisplayDate = (date: string): string =>
  dayjs(date).format('ddd, MMM D');
