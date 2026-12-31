import { between } from './colour';
import { hexOf, lchOf } from './paletteFrom';
import type { Theme } from './theme';

export type Tones = {
  /** The theme's colour at a lightness from 0 (black) to 1 (white), for what is counted, measured or coloured in. Equal steps look equal. */
  at: (lightness: number) => string;
  /** A grey at that lightness, as warm or cool as the theme's surfaces, for everything that isn't about the colour. */
  grey: (lightness: number) => string;
  /** A colour, as #rrggbb, stepped back towards the page until this share of it is left. */
  back: (hex: string, share: number) => string;
};

/** Every light and dark of the strongest colour a theme has, and of its greys. The black theme has greys only. */
export function tonesFrom(theme: Pick<Theme, 'gloss' | 'slab' | 'ground' | 'quiet'>): Tones {
  const [L, C, hue] = [theme.gloss, theme.slab].map(lchOf).sort((a, b) => b[1] - a[1])[0];
  const [, trace, warmth] = lchOf(theme.quiet);
  const kept = new Map<number, string>();
  const at = (lightness: number) => {
    const l = Math.round(Math.min(1, Math.max(0, lightness)) * 200) / 200;
    const known = kept.get(l);
    if (known) return known;
    // Strongest at the theme's own colour, and paler towards white and black, as with a real ink.
    const away = l > L ? (1 - l) / (1 - L) : l / L;
    const tone = hexOf([l, C < 0.01 ? 0 : C * Math.min(1, away) ** 0.8, hue]);
    kept.set(l, tone);
    return tone;
  };
  // A surface shows its tint more than a line of text does, so towards white and black it fades.
  const grey = (l: number) => hexOf([l, trace * (1 - (2 * l - 1) ** 2) ** 0.6, warmth]);
  return { at, grey, back: (hex, share) => between(theme.ground, hex, share) };
}
