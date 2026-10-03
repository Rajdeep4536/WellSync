import React, { useMemo } from 'react';

import { SegmentOption, ThemedSegmented } from '../themed/ThemedSegmented';

type SegmentedControlProps<T extends string> = {
  options: T[];
  value: T;
  onChange: (value: T) => void;
  uppercase?: boolean;
};

/**
 * String-options segmented control. Renders the themed sliding-thumb
 * ThemedSegmented. Like before, tapping an option calls onChange(option)
 * (ThemedSegmented skips re-selecting the already selected option).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  uppercase = true,
}: SegmentedControlProps<T>) {
  const segmentOptions = useMemo<SegmentOption<T>[]>(
    () =>
      options.map(option => ({
        value: option,
        label: uppercase ? option.toUpperCase() : option,
      })),
    [options, uppercase],
  );
  return <ThemedSegmented options={segmentOptions} value={value} onChange={onChange} />;
}
