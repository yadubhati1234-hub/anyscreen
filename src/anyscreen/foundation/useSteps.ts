import { useMemo } from 'react';

import { type Step, stepsFrom } from './steps';
import { useTheme } from './theme';

/** `count` fills in the theme's one hue, from its strongest colour to one that only just lifts off the page. See `stepsFrom`. */
export function useSteps(count: number): Step[] {
  const theme = useTheme();
  return useMemo(() => stepsFrom(theme, count), [theme, count]);
}
