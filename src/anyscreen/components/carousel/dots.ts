/** At most this many dots are to be seen. With more pages the row moves along under a window of this size. */
export const SEEN = 7;

/** One dot is one wide, and the one you are on is this much longer. */
export const EXTRA = 1.9;
/** From one dot to the next. */
export const PITCH = 2.1;

/** How wide the row is, in dots. */
export const rowOf = (count: number) => (Math.min(count, SEEN) - 1) * PITCH + 1 + EXTRA;

/** Dot `i` while the pages stand at `at`: where, how long, how large and how strong. In dots. */
export function dotAt(i: number, at: number, count: number) {
  'worklet';
  const last = count - 1;
  const now = Math.min(last, Math.max(0, at));
  const from = Math.min(Math.max(0, count - SEEN), Math.max(0, now - (SEEN - 1) / 2));
  const near = Math.max(0, 1 - Math.abs(i - now));
  // Those before it share the length with the next one, so the row never changes its own.
  const x = (i - from) * PITCH + EXTRA * Math.min(1, Math.max(0, i - now));
  const left = from > 0 ? i - from + 0.5 : 1;
  const right = from + SEEN < count ? from + SEEN - 0.5 - i : 1;
  return { x, width: 1 + EXTRA * near, scale: Math.min(1, Math.max(0, Math.min(left, right))), on: near };
}
