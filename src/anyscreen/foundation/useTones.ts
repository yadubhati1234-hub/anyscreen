import { useMemo } from 'react';

import { useTheme } from './theme';
import { type Tones, tonesFrom } from './tones';

/** Lights and darks of the theme's colour, and its greys, for charts and drawings that need more than the theme's few named colours. */
export function useTones(): Tones {
  const theme = useTheme();
  return useMemo(() => tonesFrom(theme), [theme]);
}
