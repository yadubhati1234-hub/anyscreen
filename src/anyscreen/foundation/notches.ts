import { clamp, decimalsOf } from './math';

/** Positions are counted in steps from `min`, not in value units, so steps of 0.1 never drift. */

export function stepCount(min: number, max: number, step: number) {
  return Math.max(0, Math.floor((max - min) / step + 1e-6));
}

export function toIndex(value: number, min: number, step: number, count: number) {
  return clamp(Math.round((value - min) / step), 0, count);
}

export function toValue(index: number, min: number, step: number) {
  return Number((min + index * step).toFixed(Math.max(decimalsOf(step), decimalsOf(min))));
}

/** The step a release should land on. `velocity` is in steps per second, `carry` in seconds. */
export function landing(position: number, velocity: number, count: number, carry: number) {
  'worklet';
  return clamp(Math.round(position + velocity * carry), 0, count);
}
