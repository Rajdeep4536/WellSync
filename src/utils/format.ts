export const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-US', {
    maximumFractionDigits: value % 1 === 0 ? 0 : 1,
  }).format(value);

export const formatPercent = (value: number) => `${Math.round(value)}%`;

export const formatDistance = (valueKm: number) =>
  `${formatNumber(valueKm)} km`;

export const formatDuration = (valueMin: number) =>
  `${Math.round(valueMin)} min`;
