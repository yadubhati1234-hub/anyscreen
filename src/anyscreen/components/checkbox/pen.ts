/** The mark on a 24 by 24 grid, as a tick and as the bar that stands for "some of them". Both have a corner. */
const TICK = [4.6, 12.6, 9.9, 17.9, 19.4, 6.9] as const;
const BAR = [5.5, 12, 10, 12, 18.5, 12] as const;

/** The part of the tick, by length, that lies before its corner. */
export const CORNER = 0.34;

/**
 * How much of the tick a hand has drawn, `t` of the way through the time it takes. It goes down gently, all but stops
 * to turn, and leaves the corner faster and faster, so that a line through the words can go on at the same speed.
 */
export function pen(t: number) {
  'worklet';
  if (t < 0.46) {
    const p = t / 0.46;
    return CORNER * p * (2 - p);
  }
  const p = Math.min(1, (t - 0.46) / 0.54);
  return CORNER + (1 - CORNER) * p * p * (1.6 - 0.6 * p);
}

/** The path of the mark. `bend` goes from the bar (0) to the tick (1), `drawn` is how much of it is there. */
export function markAt(bend: number, drawn: number) {
  'worklet';
  if (drawn <= 0) return 'M0 0';
  const [ax, ay, bx, by, cx, cy] = TICK.map((v, i) => BAR[i] + (v - BAR[i]) * bend);
  if (drawn < CORNER) {
    const p = drawn / CORNER;
    return `M${ax} ${ay}L${ax + (bx - ax) * p} ${ay + (by - ay) * p}`;
  }
  const p = Math.min(1, (drawn - CORNER) / (1 - CORNER));
  return `M${ax} ${ay}L${bx} ${by}L${bx + (cx - bx) * p} ${by + (cy - by) * p}`;
}

/** Where each line of the words begins, if they were all one line, and how long that is. */
export function endToEnd(widths: readonly number[]) {
  let total = 0;
  const starts = widths.map((width) => {
    total += width;
    return total - width;
  });
  return { starts, total };
}

/** Milliseconds for a line of `length` points. A long one goes faster, and none takes longer than you would wait. */
export function strokeTime(length: number) {
  return Math.min(620, 130 + length * 0.62);
}
