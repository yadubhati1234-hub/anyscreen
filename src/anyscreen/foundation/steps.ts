import { between } from './colour';
import { contrast, lchOf } from './paletteFrom';
import type { Theme } from './theme';
import { tonesFrom } from './tones';

export type Step = {
  fill: string;
  /** Reads on `fill`. */
  ink: string;
};

/** Below this a word on a middle step gets hard to read, and it is written in the darkest shade of the hue instead. */
const READS = 3.6;
/** How far the faintest step stands off the page, as a share of the way to the strongest. */
const LEAST = 0.17;

/**
 * Fills for things that are told apart by how strong they are: the parts of a whole, the levels of a map. The first is the
 * theme's strongest colour, the last only just lifts off the page, and those between look evenly spaced.
 */
export function stepsFrom(theme: Theme, count: number): Step[] {
  const { at, grey } = tonesFrom(theme);
  const [strong, page] = [theme.slab, theme.ground].map((hex) => lchOf(hex)[0]);
  return Array.from({ length: count }, (_, i) => {
    const far = i / Math.max(1, count - 1);
    const light = strong + (page - strong) * (1 - LEAST) * far;
    // At night a deep colour would glow on the dark page, so it gets greyer on its way there.
    const fill = i === 0 ? theme.slab : theme.dark ? between(at(light), grey(light), 0.45 * far) : at(light);
    // The same ink as on the strongest for as long as it can be read, so that it doesn't change between two that look alike.
    if (contrast(fill, theme.onSlab) >= READS) return { fill, ink: theme.onSlab };
    const ink = contrast(fill, theme.ground) > contrast(fill, theme.ink) ? theme.ground : theme.ink;
    return { fill, ink: contrast(fill, ink) < READS && contrast(fill, at(0.2)) > contrast(fill, ink) ? at(0.2) : ink };
  });
}
