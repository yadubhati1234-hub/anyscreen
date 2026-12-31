/** Where the bars go that stand in for lines of type, and how far each line has come. */

export type Type = { size: number; line: number };

/** Size and line height of a text style, with the phone's text setting. Without a line height, about what a phone uses. */
export function typeOf(style: { fontSize?: number; lineHeight?: number }, scale: number): Type {
  const size = (style.fontSize ?? 14) * scale;
  return { size, line: style.lineHeight ? style.lineHeight * scale : Math.round(size * 1.2) };
}

/** The bar of one line, from its top: as tall as a capital, and standing on the baseline. */
export function barOf({ size, line }: Type) {
  const base = (line - size * 1.2) / 2 + size * 0.95;
  return { top: base - size * 0.7, height: size * 0.72 };
}

/** How long each line is, as shares of the width. Set type is a little ragged, and the last line stops early. */
export function lengthsOf(lines: number, last: number) {
  return Array.from({ length: lines }, (_, i) => (i === lines - 1 ? last : [0.97, 0.92, 0.985, 0.94][i % 4]));
}

/** Milliseconds one line needs, and how long after the one above it begins. */
export const RISE = 420;
export const NEXT = 55;

export const lasting = (lines: number) => RISE + (lines - 1) * NEXT;

/** From 0 to 1, how far line `i` has come `at` milliseconds after the first one began. Fast out of the bar, soft into its place. */
export function comeOf(i: number, at: number) {
  'worklet';
  const t = Math.min(1, Math.max(0, (at - i * NEXT) / RISE));
  return 1 - (1 - t) ** 4;
}
