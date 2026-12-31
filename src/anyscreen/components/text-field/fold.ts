import { mix, progress } from '../../foundation/math';

export type Point = { x: number; y: number };
export type Stroke = { tail: Point; corner: Point; tip: Point };

/** The tick, seen from its corner. */
const TAIL = { x: -5.6, y: -5.6 };
const TIP = { x: 11, y: -12 };
/** Between the end of the text and the tick, and how much room to keep for both. */
const APART = 12;
export const TICK_ROOM = APART + TIP.x - TAIL.x + 2;
/** How long the line still is when it leaves the ground. About as long as the tick, so no ink is lost in the air. */
const SHORT = 24;

/**
 * The line under the text and the tick after it are one stroke of three points. At 0 it lies flat from `left` to
 * `right`. On the way to 1 it first closes up towards its right end, then lifts off and folds at the corner.
 * Heights are counted down from the line, so `rise` is how far above it the foot of the tick stands.
 */
export function strokeAt(fold: number, left: number, right: number, rise: number): Stroke {
  'worklet';
  const start = mix(left, Math.max(left, right - SHORT), progress(fold, 0, 0.55));
  // Not held at 1, so that a spring can take the tick a little past its place.
  const lift = Math.max(0, (fold - 0.4) / 0.6);
  const foot = { x: right + APART - TAIL.x, y: -rise };
  const flat = mix(start, right, 0.33);
  return {
    tail: { x: mix(start, foot.x + TAIL.x, lift), y: mix(0, foot.y + TAIL.y, lift) },
    corner: { x: mix(flat, foot.x, lift), y: mix(0, foot.y, lift) },
    tip: { x: mix(right, foot.x + TIP.x, lift), y: mix(0, foot.y + TIP.y, lift) },
  };
}

/** The shortest line, so that an empty field in use has one too. */
const LEAST = 22;

/** How long the line is. `text` is the width of what has been typed, `room` the width there is for it. */
export function reach(state: { typing: boolean; wrong: boolean; right: boolean }, text: number, room: number) {
  const end = Math.min(room, Math.max(LEAST, text));
  if (state.right) return Math.min(room, text);
  // Nothing typed and something wrong: the whole field is what is missing.
  if (state.wrong) return text ? end : room;
  return state.typing ? end : 0;
}

/** What is still allowed, once it is worth knowing: in the last fifth, or the last ten of a short limit. */
export function remaining(length: number, most?: number) {
  if (most === undefined) return null;
  const left = Math.max(0, most - length);
  return left <= Math.max(Math.min(10, most / 2), most / 5) ? left : null;
}

/** 0 to 1 for letter `i` of `count`, when the whole word is at `t`. They go one after another, and overlap. */
export function turnOf(t: number, i: number, count: number) {
  'worklet';
  const each = Math.min(1, 3.5 / count);
  const start = count > 1 ? (i / (count - 1)) * (1 - each) : 0;
  return progress(t, start, start + each);
}
