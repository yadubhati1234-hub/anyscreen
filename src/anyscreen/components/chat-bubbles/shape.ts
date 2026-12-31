export type Said = { id: string; mine: boolean };
/** Which of its neighbours are from the same person. */
export type Joined = { above: boolean; below: boolean };

export function joinedAt(all: readonly Said[], i: number, typing = false): Joined {
  const now = all[i];
  const last = i === all.length - 1;
  return { above: all[i - 1]?.mine === now.mine, below: last ? typing && !now.mine : all[i + 1].mine === now.mine };
}

/** Corners, clockwise from the upper left. On the side it is said from, those that touch a neighbour are small. */
export function cornersOf({ above, below }: Joined, mine: boolean, big: number, small: number): [number, number, number, number] {
  const top = above ? small : big;
  const bottom = below ? small : big;
  return mine ? [big, top, bottom, big] : [top, big, big, bottom];
}
