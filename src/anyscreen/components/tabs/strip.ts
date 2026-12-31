export type Spot = { x: number; width: number };

/** Where the line under the names stands while the pages move from one to the next. Its front edge runs ahead, and the back edge follows. */
export function markAt(spots: readonly Spot[], at: number): Spot {
  'worklet';
  if (!spots.length) return { x: 0, width: 0 };
  const held = Math.min(spots.length - 1, Math.max(0, at));
  const i = Math.min(spots.length - 2, Math.floor(held));
  if (spots.length === 1) return spots[0];
  const [a, b, t] = [spots[i], spots[i + 1], held - i];
  const ahead = 1 - (1 - t) ** 2;
  const behind = t * t;
  const left = a.x + (b.x - a.x) * behind;
  const right = a.x + a.width + (b.x + b.width - a.x - a.width) * ahead;
  return { x: left, width: right - left };
}

/** How far the row of names is pushed aside, so that the one in view has its neighbours next to it. */
export function pushAt(spots: readonly Spot[], at: number, room: number, inset: number) {
  'worklet';
  if (!spots.length) return 0;
  const last = spots[spots.length - 1];
  const most = Math.max(0, last.x + last.width + inset - room);
  const held = Math.min(spots.length - 1, Math.max(0, at));
  const i = Math.min(Math.max(0, spots.length - 2), Math.floor(held));
  const next = spots[Math.min(spots.length - 1, i + 1)];
  const middle = (s: Spot) => {
    'worklet';
    return Math.min(most, Math.max(0, s.x + s.width / 2 - room / 2));
  };
  return middle(spots[i]) + (middle(next) - middle(spots[i])) * (held - i);
}
