/** Pure helpers. Every one is a worklet, so it can be called from gestures and animated styles. */

export function clamp(v: number, lo: number, hi: number) {
  'worklet';
  return Math.min(hi, Math.max(lo, v));
}

/** `t` of the way from `a` to `b`. */
export function mix(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

/** Where `v` lies between `a` and `b`, as 0 to 1, held at the ends. */
export function progress(v: number, a: number, b: number) {
  'worklet';
  return a === b ? 0 : clamp((v - a) / (b - a), 0, 1);
}

/** Remainder that is never negative. */
export function mod(v: number, n: number) {
  'worklet';
  return ((v % n) + n) % n;
}

/** Pulling past an end: each extra point moves less, and never reaches `limit`. */
export function resist(over: number, limit: number) {
  'worklet';
  return Math.sign(over) * (1 - 1 / ((Math.abs(over) * 0.55) / limit + 1)) * limit;
}

/** The pull that `resist` would turn into `shown`. Lets a finger catch something mid-stretch without a jump. */
export function unresist(shown: number, limit: number) {
  'worklet';
  const o = Math.min(Math.abs(shown), limit * 0.98);
  return (Math.sign(shown) * (limit / 0.55) * o) / (limit - o);
}

/** `v` inside `lo..hi`, and resisted outside it. */
export function rubber(v: number, lo: number, hi: number, limit: number) {
  'worklet';
  const inside = clamp(v, lo, hi);
  return inside + resist(v - inside, limit);
}

/** How much further something thrown at `velocity` (per second) would coast, as a scroll view does. */
export function project(velocity: number, deceleration = 0.998) {
  'worklet';
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

/** The entry of `stops` closest to `v`. */
export function nearest(v: number, stops: readonly number[]) {
  'worklet';
  let best = stops[0];
  for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i] - v) < Math.abs(best - v)) best = stops[i];
  return best;
}

/** Decimal places in a step such as 0.25. */
export function decimalsOf(step: number) {
  const text = String(step);
  if (text.includes('e-')) return Number(text.split('e-')[1]);
  return text.split('.')[1]?.length ?? 0;
}
