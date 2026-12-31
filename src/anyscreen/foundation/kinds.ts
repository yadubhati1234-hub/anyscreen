import { between } from './colour';
import { contrast, hexOf, lchOf } from './paletteFrom';
import { type Step, stepsFrom } from './steps';
import type { Theme } from './theme';

/**
 * The company a theme's colour keeps: how far each one lies from its hue, how light it is, and how strong. First its
 * neighbours and a pale one of its own, then a single warm (or cool) one from across the circle, then quiet ones. So a
 * chart with three or four kinds stays in one family, and one with seven can still be read.
 */
const COMPANY = [
  [-66, 0.76, 0.115],
  [0, 0.85, 0.075],
  [44, 0.72, 0.13],
  [168, 0.81, 0.115],
  [0, 0.72, 0.022],
  [22, 0.55, 0.14],
  [-100, 0.8, 0.1],
  [80, 0.8, 0.09],
] as const;

/**
 * Fills for things that are told apart by what they are, not by how much: the parts of a budget, the layers of traffic. The first is the
 * theme's own colour, the others go with it. A theme without a colour gets its greys.
 */
export function kindsFrom(theme: Theme, count: number): Step[] {
  const [, strength, hue] = lchOf(theme.slab);
  if (theme.single || strength < 0.03) return stepsFrom(theme, Math.max(4, count + 1)).slice(0, count);
  const white = '#ffffff';
  return Array.from({ length: count }, (_, i) => {
    if (i === 0) return { fill: theme.slab, ink: theme.onSlab };
    // After a full round they start again, paler.
    const [turn, light, chroma] = COMPANY[(i - 1) % COMPANY.length];
    const round = Math.floor((i - 1) / COMPANY.length);
    const fill = hexOf([light - (theme.dark ? 0.04 : 0) + round * 0.08, chroma * 0.6 ** round, (hue + turn + 360) % 360]);
    return { fill, ink: contrast(fill, white) > 4 ? white : '#15151a' };
  });
}

/** `count` steps of one fill, from itself to a pale one that still belongs to it: the parts of a kind. */
export function shadesFrom(theme: Theme, { fill, ink }: Step, count: number): Step[] {
  return Array.from({ length: count }, (_, i) => {
    const paler = between(theme.ground, fill, 1 - (0.62 * i) / Math.max(1, count - 1));
    return { fill: paler, ink: contrast(paler, ink) >= Math.min(3.4, contrast(paler, theme.ink)) ? ink : theme.ink };
  });
}
