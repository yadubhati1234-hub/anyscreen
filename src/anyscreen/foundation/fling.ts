import { type AnimationCallback, withDelay, withSpring } from 'react-native-reanimated';

import type { spring } from './motion';

type Spring = ReturnType<typeof spring> & { energyThreshold?: number };

/** Per second, in whatever `to` is measured in. */
const NUDGE = 1e-3;

/**
 * `withSpring` that keeps the whole throw. By itself, Reanimated drops a velocity that points away from
 * where the spring is going, and skips a spring that is already there. Behind a delay, even one of 0, it does neither.
 *
 * It also always ends. Reanimated stops a spring when little is left of the energy it started with. A finger that let go
 * a rounding error away from `to` leaves next to none, which the spring then never gets below, and `done` never came.
 * `NUDGE` is too slow to see, and enough to measure the rest by.
 */
export function fling(to: number, config: Spring & { velocity: number }, done?: AnimationCallback) {
  'worklet';
  return withDelay(0, withSpring(to, Math.abs(config.velocity) < NUDGE ? { ...config, velocity: NUDGE } : config, done));
}
