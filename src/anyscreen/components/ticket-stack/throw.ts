import { clamp, progress, project, resist } from '../../foundation/math';

/** Where a card is: how far its middle has moved, in points, and how far it has turned, in degrees. */
export type Pose = { x: number; y: number; turn: number };
export type Point = { x: number; y: number };

const RAD = Math.PI / 180;
/** Degrees per square point: held at the bottom of a tall card, 100 points sideways lean it by about 6 degrees. */
const LEAN = 0.00065;
/** A card let go keeps gaining speed until it is off the page, in points per second squared. */
const PULL = 2600;

function rotate(p: Point, degrees: number): Point {
  'worklet';
  const [c, s] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)];
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

/** The spot on the card, measured from its middle, that is under a finger at `touch` (also from the middle, at rest). */
export function gripOf(touch: Point, pose: Pose): Point {
  'worklet';
  return rotate({ x: touch.x - pose.x, y: touch.y - pose.y }, -pose.turn);
}

/** How a card hangs behind the finger that drags it: the part it is not held by lags, so it turns around the grip. */
export function leanOf(grip: Point, moved: Point) {
  'worklet';
  return resist((grip.x * moved.y - grip.y * moved.x) * LEAN, 40);
}

/** The pose that keeps `grip` exactly under the finger while the card is turned by `turn`. */
export function hang(grip: Point, touch: Point, turn: number): Pose {
  'worklet';
  const g = rotate(grip, turn);
  return { x: touch.x - g.x, y: touch.y - g.y, turn };
}

/** How far a card has to go before letting go sends it off. */
export function decidingPoint(width: number) {
  'worklet';
  return width * 0.3;
}

/** -1 to throw it left, 1 to throw it right, 0 to let it come back. A throw against the way it was carried brings it back. */
export function sideOf(x: number, velocity: number, width: number): -1 | 0 | 1 {
  'worklet';
  const heading = x + project(velocity) * 0.3;
  if (Math.abs(heading) < decidingPoint(width) || heading * x < 0) return 0;
  return heading < 0 ? -1 : 1;
}

/** 0 while a card lies on the pile, 1 once it has made way for the next. */
export function awayOf(x: number, width: number) {
  'worklet';
  return progress(Math.abs(x), 0, width);
}

/** How long a card takes to cover `distance` when it sets off at `speed`, and the easing that starts at exactly that speed. */
export function flightOf(distance: number, speed: number) {
  'worklet';
  const start = Math.max(0, speed);
  const seconds = (Math.sqrt(start * start + 2 * PULL * distance) - start) / PULL;
  return { seconds, first: clamp((start * seconds) / distance, 0, 1) };
}
