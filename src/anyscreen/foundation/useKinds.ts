import { useMemo } from 'react';

import { kindsFrom } from './kinds';
import type { Step } from './steps';
import { useTheme } from './theme';

/** `count` fills for things of different kinds: the theme's own colour and calm neighbours of it. See `kindsFrom`. */
export function useKinds(count: number): Step[] {
  const theme = useTheme();
  return useMemo(() => kindsFrom(theme, count), [theme, count]);
}
