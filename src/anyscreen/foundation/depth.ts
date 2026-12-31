import type { ViewStyle } from 'react-native';

import { between } from './colour';
import { shadows } from './shadows';
import type { Theme } from './theme';

export type Depth = 'card' | 'key' | 'well' | 'sheet';

/**
 * Where a surface lies: a `card` on the page, a `key` on a card, a `well` cut into it, and a `sheet` that comes up from the
 * bottom. By day soft shadows tell them apart. At night only the grey does: what is nearer is lighter, and everything is
 * one flat colour, without shine or edges of light.
 */
export function depth(theme: Theme, how: Depth): ViewStyle {
  const { dark, raised, ink } = theme;
  if (dark) return { backgroundColor: how === 'key' ? between(raised, ink, 0.1) : how === 'well' ? theme.canvas : raised };
  if (how === 'well') return { backgroundColor: between('#ffffff', ink, 0.045) };
  if (how === 'key') return { backgroundColor: '#ffffff', boxShadow: '0px 0px 0px 0.5px rgba(16,18,24,0.1), 0px 1px 2px rgba(16,18,24,0.1)' };
  return { backgroundColor: raised, boxShadow: how === 'sheet' ? '0px 0px 0px 0.5px rgba(16,18,24,0.06), 0px -8px 30px rgba(16,18,24,0.08)' : shadows.card };
}
