/** Ticks on the way to the end. */
export const TICKS = 12;

/**
 * How much of the key is black after it has been held for a share of the time, both 0 to 1.
 * Slow at first and then faster, so letting go in time is easy and the end feels like a decision.
 */
export function filled(held: number) {
  'worklet';
  return held ** 1.7;
}

/** The ticks lie evenly along the key, so they come closer together as the lacquer speeds up. */
export function ticksPassed(fill: number) {
  'worklet';
  return Math.min(TICKS - 1, Math.floor(fill * TICKS));
}
