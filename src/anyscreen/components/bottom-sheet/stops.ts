import { nearest, project } from '../../foundation/math';

/** Stops as heights in points, lowest first: up to 1 is a share of the screen, above that is points already. */
export function toHeights(stops: readonly number[], screen: number, most: number) {
  const heights = stops.map((s) => Math.min(most, Math.round(s <= 1 ? s * screen : s)));
  return [...new Set(heights)].sort((a, b) => a - b);
}

/** Faster than this, in points per second, a release is a flick and always leaves the stop it is at. */
const FLICK = 400;
/** A stop closer than this is the one the sheet is at. */
const HERE = 8;

/**
 * Where a sheet comes to rest when it is let go at `height`, moving at `velocity` (points per second, up is positive).
 * `places` are the heights it may rest at, lowest first, with 0 among them if it can be closed.
 */
export function land(height: number, velocity: number, places: readonly number[]) {
  'worklet';
  // A throw carries the sheet for 0.15 seconds of its speed. Coasting as far as a scroll view does would skip a stop
  // with every ordinary flick.
  const heading = nearest(height + project(velocity, 0.9934), places);
  if (Math.abs(velocity) < FLICK) return heading;
  if (velocity > 0) {
    const next = places.find((p) => p > height + HERE) ?? places[places.length - 1];
    return Math.max(next, heading);
  }
  const next = places.findLast((p) => p < height - HERE) ?? places[0];
  return Math.min(next, heading);
}
