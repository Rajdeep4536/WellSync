export const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-US', {
    maximumFractionDigits: value % 1 === 0 ? 0 : 1,
  }).format(value);

export const formatPercent = (value: number) => `${Math.round(value)}%`;

export const formatDistance = (valueKm: number) =>
  `${formatNumber(valueKm)} km`;

export const formatDuration = (valueMin: number) =>
  `${Math.round(valueMin)} min`;

export type TrendDelta = {
  /** Human-readable label to display. */
  label: string;
  /** Whether the change is positive / neutral (true) or negative (false). */
  positive: boolean;
  /**
   * Whether we have a meaningful baseline to compare against. When false the
   * label reads "New this week" / "No data yet" and the trend indicator icon
   * should be rendered in a neutral style rather than up/down.
   */
  hasBaseline: boolean;
};

/**
 * Format a week-over-week delta in a user-friendly way:
 *
 *   - If the previous period is 0 (fresh install, first week), avoid the
 *     divide-by-(nearly)-zero blowup that used to produce "500,000% vs last
 *     week". Return "New this week" instead.
 *   - Cap displayed percentages at "999+" so we never show absurd numbers.
 *   - Otherwise render as "12.4% vs last week" with one decimal.
 */
export const formatTrendDelta = (current: number, previous: number): TrendDelta => {
  const safeCurrent = Number.isFinite(current) ? Math.max(0, current) : 0;
  const safePrevious = Number.isFinite(previous) ? Math.max(0, previous) : 0;

  if (safePrevious <= 0) {
    return {
      label: safeCurrent > 0 ? 'New this week' : 'No data yet',
      positive: true,
      hasBaseline: false,
    };
  }

  const pct = ((safeCurrent - safePrevious) / safePrevious) * 100;
  const abs = Math.abs(pct);
  const displayed = abs >= 999 ? '999+' : abs.toFixed(1);
  return {
    label: `${displayed}% vs last week`,
    positive: pct >= 0,
    hasBaseline: true,
  };
};
