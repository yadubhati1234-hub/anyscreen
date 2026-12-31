/** Milliseconds to drop `distance` points. Four times as far takes twice as long, as with anything that falls. */
export function fallTime(distance: number) {
  'worklet';
  return Math.min(400, 24 * Math.sqrt(Math.abs(distance)));
}

/** Speeding up all the way, from a small push. */
export function falling(t: number) {
  'worklet';
  return t * (0.25 + 0.75 * t);
}

/** Points per second at the end of a fall. */
export function impact(distance: number) {
  'worklet';
  return distance === 0 ? 0 : (distance * 1.75 * 1000) / fallTime(distance);
}

/** How far to the side it is, `p` of the way. It leaves from `from`, swings out by `reach` and ends in its ring. */
export function sideAt(p: number, from: number, reach: number) {
  'worklet';
  const on = Math.min(1, Math.max(0, p));
  return from * (1 - on) * (1 - on) + reach * Math.sin(Math.PI * on);
}

/** A neighbour is a hop. Further away it has rings to get round. */
export function reachOf(distance: number) {
  'worklet';
  return Math.min(18, 5 + Math.abs(distance) * 0.06);
}

/** How long it is drawn out along its way when it runs `lag` points ahead of itself. 1 is round. */
export function stretchOf(lag: number) {
  'worklet';
  const l = Math.abs(lag);
  return 1 + (0.55 * l) / (l + 26);
}

/** The ring closest to `y` that is open. A closed one is `null`. -1 if there is none. */
export function closest(y: number, rings: readonly (number | null)[]) {
  'worklet';
  let best = -1;
  let least = Infinity;
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    if (ring === null) continue;
    const off = Math.abs(ring - y);
    if (off < least) {
      best = i;
      least = off;
    }
  }
  return best;
}
