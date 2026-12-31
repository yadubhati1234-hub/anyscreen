import { mix } from '../../foundation/math';

/** How much of each card shows behind the one in front of it. */
export const PEEK = 9;
/** Between two cards when the pile is open. */
export const GAP = 8;
/** Each card further back is smaller by this much. */
const SMALLER = 0.07;

export function sizeAt(rank: number, open: number) {
  'worklet';
  return 1 - SMALLER * Math.max(0, rank) * (1 - Math.min(1, open));
}

/**
 * How far a card is from where the front one lies, counted away from the edge. In the pile its far side shows `PEEK`
 * past the one before it, whatever the two heights are. `rank` may lie between two places while it moves.
 */
export function liftAt(rank: number, open: number, height: number, front: number, inList: number) {
  'worklet';
  const piled = rank <= 0 ? 0 : Math.min(1, rank) * (front - (height * (1 + sizeAt(rank, 0))) / 2) + rank * PEEK;
  return mix(piled, inList, open);
}

/** Where each card lies in the open list, front one first. */
export function listed(heights: readonly number[]) {
  let at = 0;
  return heights.map((h) => {
    const here = at;
    at += h + GAP;
    return here;
  });
}

/** How far the finger moves to open the pile: as far as the furthest card's far side does. */
export function reachOf(heights: readonly number[]) {
  const last = heights.length - 1;
  if (last < 1) return 0;
  return listed(heights)[last] + heights[last] - (heights[0] + last * PEEK);
}
