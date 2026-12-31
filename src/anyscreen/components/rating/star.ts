/*
 * A star of five kites that meet in the middle. The first one points up and the others follow clockwise. Lengths are parts of the
 * distance from the middle to a tip.
 */

export const POINTS = 5;
/** How far out the notches between the points lie. A star drawn with five straight lines has 0.38; this one is fuller. */
const NOTCH = 0.47;
const TURN = (2 * Math.PI) / POINTS;

type Dot = [number, number];

/** One corner of a path, cut off by a curve that begins `r` before it and ends `r` after it. */
function corner([px, py]: Dot, [x, y]: Dot, [nx, ny]: Dot, r: number, first: boolean) {
  const [a, b] = [Math.hypot(px - x, py - y), Math.hypot(nx - x, ny - y)];
  const f = (v: number) => v.toFixed(3);
  const from = [x + ((px - x) / a) * Math.min(r, a / 2), y + ((py - y) / a) * Math.min(r, a / 2)];
  const to = [x + ((nx - x) / b) * Math.min(r, b / 2), y + ((ny - y) / b) * Math.min(r, b / 2)];
  return `${first ? 'M' : 'L'}${f(from[0])} ${f(from[1])}Q${f(x)} ${f(y)} ${f(to[0])} ${f(to[1])}`;
}

/** How far from the middle a kite begins. Moved out along its own middle, it leaves the same space to both neighbours. */
export const begins = (gap: number) => gap / 2 / Math.sin(TURN / 2);

/** The corners of kite `i` in a star of this size, `long` of its full length: the middle, a notch, the tip and the other notch. */
export function kite(i: number, size: number, gap: number, long = 1): Dot[] {
  const r = size / 2;
  const out = begins(gap);
  const shape: Dot[] = [
    [0, -out],
    [-Math.sin(TURN / 2) * NOTCH * r * long, -Math.cos(TURN / 2) * NOTCH * r * long - out],
    [0, -out - (r - out) * long],
    [Math.sin(TURN / 2) * NOTCH * r * long, -Math.cos(TURN / 2) * NOTCH * r * long - out],
  ];
  const [c, s] = [Math.cos(i * TURN), Math.sin(i * TURN)];
  return shape.map(([x, y]) => [r + x * c - y * s, r + x * s + y * c]);
}

/** The space between two kites: a hair, and at small sizes still a visible one. */
export const gapFor = (size: number) => Math.max(0.9, size * 0.011);

/** Kite `i` as an SVG path, slightly rounded, most of all at its tip. */
export function kitePath(i: number, size: number, long = 1): string {
  const dots = kite(i, size, gapFor(size), long);
  const round = [0.01, 0.028, 0.05, 0.028].map((part) => part * size * long);
  return `${dots.map((d, k) => corner(dots[(k + 3) % 4], d, dots[(k + 1) % 4], round[k], k === 0)).join('')}Z`;
}

/** How much of kite `i` is out for a rating, from 0 to 1. */
export function given(value: number, i: number) {
  'worklet';
  return Math.max(0, Math.min(1, value - i));
}

/** The angle of a place around the middle, clockwise, in kites: 0 to 1 is the first one, from notch to notch. */
export function around(x: number, y: number, size: number) {
  'worklet';
  const turns = Math.atan2(x - size / 2, size / 2 - y) / TURN + 0.5;
  return ((turns % POINTS) + POINTS) % POINTS;
}

/** How far the star reaches in this direction, as an angle like the one from `around`. */
export function edge(turns: number, size: number) {
  'worklet';
  const off = Math.abs(turns - Math.floor(turns) - 0.5) * TURN;
  return ((size / 2) * NOTCH * Math.sin(TURN / 2)) / (Math.sin(off) + NOTCH * Math.sin(TURN / 2 - off));
}

/** The way from one angle to the next, the short way round. Going over the top doesn't jump from five to none. */
export function onward(from: number, to: number) {
  'worklet';
  const way = to - from;
  return way > POINTS / 2 ? way - POINTS : way < -POINTS / 2 ? way + POINTS : way;
}

/** A rating for a place: every step that has been begun counts. */
export function reached(turns: number, step: number) {
  'worklet';
  return Math.max(0, Math.min(POINTS, Math.ceil(turns / step - 0.001) * step));
}
