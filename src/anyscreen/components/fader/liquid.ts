import { clamp, resist } from '../../foundation/math';

/** The steepest the surface gets, in degrees. */
const STEEPEST = 11;

/**
 * The tilt of the surface in degrees. `lag` is how far the liquid is behind the level, as a share of the block, `side`
 * is where the finger holds the block, -1 to 1, and `phone` is how far the phone is turned, -1 to 1.
 */
export function tiltAt(lag: number, side: number, phone: number) {
  'worklet';
  // Pushed up on the right, the right side is ahead. Held in the middle it still leans a little, the way a right hand pushes.
  const hand = clamp(side * 0.8 + 0.45, -1, 1);
  return resist(-lag * hand * 150 - phone * 6, STEEPEST);
}

/**
 * The same tilt, held back where the surface would reach the bottom or the top of the block. Without this an empty block
 * would show a wedge of liquid, and a full one a gap. `long` and `wide` are the block's size along and across its movement.
 */
export function levelled(degrees: number, level: number, long: number, wide: number) {
  'worklet';
  const room = Math.max(0, Math.min(level, 1 - level)) * long;
  const most = (Math.atan2(room, wide / 2) * 180) / Math.PI;
  return clamp(degrees, -most, most);
}

/** Past an end: how much longer the block gets, how much narrower, and which end stays where it is. */
export function stretchAt(level: number) {
  'worklet';
  const over = level - clamp(level, 0, 1);
  const more = Math.abs(over) * 0.5;
  return { long: 1 + more, wide: 1 - more * 0.9, up: over > 0 };
}
