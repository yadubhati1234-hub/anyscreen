import { type AnimationCallback, withDelay, withSpring } from 'react-native-reanimated';

import type { spring } from './motion';

type Spring = ReturnType<typeof spring> & { energyThreshold?: number };

/**
 * `withSpring` that keeps the whole throw. By itself, Reanimated drops a velocity that points away from
 * where the spring is going, and skips a spring that is already there. Behind a delay, even one of 0, it does neither.
 */
export function fling(to: number, config: Spring & { velocity: number }, done?: AnimationCallback) {
  'worklet';
  return withDelay(0, withSpring(to, config, done));
}
