import { type Palette, signs, signsAtNight } from './themes';

export type Lch = [lightness: number, chroma: number, hue: number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** OKLCH: lightness, strength and hue the way the eye spaces them, so that equal steps look equal in every colour. */
export function lchOf(hex: string): Lch {
  const [r, g, b] = channels(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const c = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, c), (Math.atan2(c, a) * 180) / Math.PI];
}

function rgbOf([L, C, H]: Lch) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Colours a screen can't show give up strength, never lightness or hue. */
export function hexOf([L, C, H]: Lch) {
  let c = C;
  while (c > 0.001 && rgbOf([L, c, H]).some((v) => v < -0.0005 || v > 1.0005)) c -= 0.002;
  return `#${rgbOf([L, Math.max(0, c), H]).map((v) => Math.round(255 * toGamma(Math.min(1, Math.max(0, v)))).toString(16).padStart(2, '0')).join('')}`;
}

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** From 1 (the same) to 21 (black on white), as WCAG counts it. */
export function contrast(one: string, other: string) {
  const [a, b] = [luminance(one), luminance(other)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

/** The least contrast between small text and what it lies on. */
const READS = 4.5;

/** A colour in the shade that can be read on `surface`: as it is if it can, and otherwise lighter or darker by as little as it takes. */
export function readAs(colour: string, surface: string, least = READS) {
  let [L, C, hue] = lchOf(colour);
  const step = luminance(surface) > 0.18 ? -0.01 : 0.01;
  while (contrast(hexOf([L, C, hue]), surface) < least && L > 0 && L < 1) L += step;
  return hexOf([L, C, hue]);
}

/** Text on `surface`: white if that reads, and otherwise nearly black, with a trace of the same colour. */
const on = (surface: string) => (contrast(surface, '#ffffff') >= READS ? '#ffffff' : hexOf([0.17, 0.03, lchOf(surface)[2]]));

/**
 * A whole theme from one colour, as #rrggbb. The surfaces are neutral, with a trace of its warmth or coolness. The colour
 * itself goes on what matters: the main action, whatever is on, and links, there in the shade that can be read.
 */
export function paletteFrom(colour: string, name = 'Yours'): Palette {
  const own = colour.toLowerCase();
  const [, C, hue] = lchOf(own);
  const trace = Math.min(1, C / 0.1);
  const grey = (l: number, c: number) => hexOf([l, c * trace, hue]);
  const see = (hex: string, a: number) => `rgba(${channels(hex).map((v) => Math.round(v * 255)).join(',')},${a})`;

  const day = { ground: '#ffffff', canvas: grey(0.968, 0.003), raised: '#ffffff', well: grey(0.953, 0.0035), press: grey(0.918, 0.006) };
  const deep = { ground: grey(0.145, 0.005), canvas: grey(0.145, 0.005), raised: grey(0.21, 0.007), well: grey(0.232, 0.008), press: grey(0.285, 0.009) };
  const [ink, chalk] = [grey(0.175, 0.008), grey(0.975, 0.002)];
  // A button has its words to be seen by, so it only has to lift off the page. A link has nothing else.
  const [print, lamp] = [readAs(own, day.ground, 1.4), readAs(own, deep.ground, 3)];
  const [link, glow] = [readAs(own, day.press), readAs(own, deep.press)];
  return {
    slug: 'yours',
    name,
    swatch: colour,
    light: {
      dark: false, ...day, line: see(ink, 0.09), ink, quiet: grey(0.515, 0.012), faint: grey(0.77, 0.008), tint: link, wash: see(link, 0.09),
      slab: print, onSlab: on(print), gloss: print, onGloss: on(print), ...signs,
    },
    dark: {
      dark: true, ...deep, line: see(chalk, 0.1), ink: chalk, quiet: grey(0.72, 0.01), faint: grey(0.47, 0.012), tint: glow, wash: see(glow, 0.15),
      slab: lamp, onSlab: on(lamp), gloss: lamp, onGloss: on(lamp), ...signsAtNight,
    },
  };
}
