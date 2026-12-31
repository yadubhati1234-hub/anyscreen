import { nearest, project } from '../../foundation/math';

/** Between the thumb and the wall of the track, at rest. */
export const GAP = 4;
/** How close to the wall it can be pushed. */
const WALL = 1.5;

/**
 * The thumb's left edge and width. `lag` is how far its tail is behind it, in options: the faster it goes, the longer
 * it gets. The wall of the track stops its front edge while the back keeps coming, less and less, so there it is squeezed.
 */
export function thumbAt(middle: number, width: number, lag: number, track: number) {
  'worklet';
  const long = width * (1 + Math.min(Math.abs(lag) * 0.4, 0.14));
  const left = middle - long / 2;
  const right = track - left - long;
  const over = Math.max(0, WALL - left, WALL - right);
  const squeezed = long - over / (1 + over / (long * 0.3));
  if (left < WALL) return { left: WALL, width: squeezed };
  return { left: right < WALL ? track - WALL - squeezed : left, width: squeezed };
}

/** The option to come to rest on: the one it was heading for when it was let go, at `speed` points a second. */
export function landing(middle: number, speed: number, middles: readonly number[]) {
  'worklet';
  return middles.indexOf(nearest(middle + project(speed, 0.99), middles));
}

/** The option under a finger at `x`. The ends of the track belong to the first and the last. */
export function optionAt(x: number, middles: readonly number[], widths: readonly number[]) {
  'worklet';
  const outside = middles.map((m, i) => Math.abs(x - m) - widths[i] / 2);
  return outside.indexOf(Math.min(...outside));
}
