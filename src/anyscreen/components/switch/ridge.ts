import { clamp, resist } from '../../foundation/math';

/** How far the push has to go, as a share of the slot, to bring the bead to the top of the ridge in the middle. */
export const TOP = 0.7;
/** Set so that the bead is exactly halfway when the push gets to `TOP`. */
const CLIMB = (TOP - 0.5) / TOP ** 3;
/** How far a push past the end can take it. */
const GIVE = 0.3;

/** Up one side of the ridge: with the push at first, and slower the steeper it gets. It waits at the top. */
function climb(push: number) {
  'worklet';
  if (push < 0) return resist(push, GIVE);
  return push < TOP ? push - CLIMB * push ** 3 : 0.5;
}

/** Where the bead is, 0 to 1, for a push from 0 (off) to 1 (on). `side` is the side of the ridge it is on. */
export function beadAt(push: number, side: number) {
  'worklet';
  return side ? 1 - climb(1 - push) : climb(push);
}

/** The side it is on after a push. Coming back takes as much of a push as going over did. */
export function sideOf(push: number, side: number) {
  'worklet';
  if (side) return push <= 1 - TOP ? 0 : 1;
  return push >= TOP ? 1 : 0;
}

/** The side it falls to when it is let go at `velocity`, in slots a second: over the ridge if the throw carries it there. */
export function landing(push: number, velocity: number, side: number) {
  'worklet';
  return sideOf(push + velocity * 0.1, side);
}

/** How close to the wall the bead can be squeezed, as a share of its width. */
const WALL = 0.04;

/**
 * The bead's left edge and width, in points. `lean` is how far the push is ahead of it, in slots: the front goes with
 * the push while the back stays behind. At the wall the front stops and the back keeps coming, less and less.
 */
export function shapeAt(at: number, lean: number, size: { slot: number; bead: number; gap: number }) {
  'worklet';
  const { slot, bead, gap } = size;
  const travel = slot - bead - 2 * gap;
  const long = Math.min(Math.abs(lean) * travel * 0.9, bead * 0.26);
  const wall = bead * WALL;
  const left = gap + at * travel - (lean < 0 ? long : 0);
  const right = slot - left - bead - long;
  const over = Math.max(0, wall - left, wall - right);
  const width = bead + long - over / (1 + over / (bead * 0.4));
  if (left < wall) return { left: wall, width };
  return { left: right < wall ? slot - wall - width : left, width };
}

/** How much of the bead's other half has come round, as the edge between the two: 1 is none of it, -1 all of it. */
export function edgeAt(at: number) {
  'worklet';
  return Math.cos(Math.PI * clamp(at, 0, 1));
}
