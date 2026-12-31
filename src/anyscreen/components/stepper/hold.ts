import { clamp, decimalsOf } from '../../foundation/math';

export type Range = { min: number; max: number; step: number };

/** How many steps of a hold go one at a time, and up to where they go by fives. After that it's tens. */
const ONES = 11;
const FIVES = 19;

/** The wait in milliseconds after step `n` of a hold, where step 1 is the touch itself. */
export function pause(n: number) {
  if (n === 1) return 350;
  // Bigger steps say more each, so they come a little slower.
  return n < ONES ? Math.max(80, 190 * 0.87 ** (n - 2)) : 130;
}

/** Where step `n` of a hold leads. Fives and tens land on round numbers, not five or ten further on. */
export function advance(value: number, direction: 1 | -1, n: number, { min, max, step }: Range) {
  const stride = step * (n <= ONES ? 1 : n <= FIVES ? 5 : 10);
  const near = value / stride;
  const round = (direction > 0 ? Math.floor(near + 1e-6) + 1 : Math.ceil(near - 1e-6) - 1) * stride;
  const next = stride === step ? value + direction * step : min + Math.round((round - min) / step) * step;
  return Number(clamp(next, min, max).toFixed(Math.max(decimalsOf(step), decimalsOf(min))));
}
