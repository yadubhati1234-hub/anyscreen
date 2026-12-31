/** What the pen has drawn: one height for every `every` seconds, the last one at `at`. */
export type Trace = { ys: number[]; at: number };

/** One frame of a pen that is pulled to `to` within about `reach` seconds, without swinging past it. Returns its place and its speed. */
export function follow(y: number, speed: number, to: number, dt: number, reach: number): [number, number] {
  'worklet';
  const w = 2 / reach;
  const x = w * dt;
  const fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const off = y - to;
  const push = (speed + w * off) * dt;
  return [to + (off + push) * fade, (speed - w * push) * fade];
}

/** Writes down where the pen is at `now`, once for every step that has passed, and forgets what is older than `keep` steps. */
export function write(trace: Trace, y: number, now: number, every: number, keep: number) {
  'worklet';
  const before = trace.ys[trace.ys.length - 1] ?? y;
  const steps = Math.floor((now - trace.at) / every);
  // After a pause in the background there is nothing to draw but a straight line.
  for (let i = 1; i <= Math.min(steps, keep); i++) trace.ys.push(before + ((y - before) * i) / steps);
  if (steps > 0) trace.at += steps * every;
  if (trace.ys.length > keep) trace.ys.splice(0, trace.ys.length - keep);
  return trace;
}

/** The height of the line `ago` seconds before `now`, where the pen itself is at `y`. */
export function lookBack(trace: Trace, y: number, now: number, ago: number, every: number) {
  'worklet';
  const { ys, at } = trace;
  const i = ys.length - 1 - (ago - (now - at)) / every;
  if (i >= ys.length - 1) return now > at ? ys[ys.length - 1] + (y - ys[ys.length - 1]) * (1 - ago / (now - at)) : y;
  const k = Math.max(0, Math.floor(i));
  return ys[k] + (ys[Math.min(ys.length - 1, k + 1)] - ys[k]) * Math.max(0, i - k);
}

/** The lowest and the highest that can be seen, with air around it, and never less than `least` apart. */
export function spanOf(ys: readonly number[], count: number, y: number, least: number) {
  'worklet';
  let [low, high] = [y, y];
  for (let i = Math.max(0, ys.length - count); i < ys.length; i++) {
    low = Math.min(low, ys[i]);
    high = Math.max(high, ys[i]);
  }
  const more = Math.max(0, least - (high - low)) / 2;
  const air = (high - low + 2 * more) * 0.12;
  return [low - more - air, high + more + air];
}
