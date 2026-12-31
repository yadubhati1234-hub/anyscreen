import { clamp } from '../../foundation/math';
import { spring } from '../../foundation/motion';

/** How much of the way the bolt has to be taken by hand. The rest it does by itself. */
export const BY_HAND = 0.9;

/** Falling back to the start. Slower than `springs.settle`, because this is a heavy thing. */
export const FALL = spring(0.52, 0.86);

/**
 * The speed a bolt let go at `x` may keep. A flick carries it on a little, but never as far as
 * `catchAt`: only a hand can take it there.
 */
export function slip(velocity: number, x: number, catchAt: number) {
  'worklet';
  return clamp(velocity, -3000, (catchAt - x) * 24);
}
