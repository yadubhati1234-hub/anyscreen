export type Range = { from: number; to: number };

/** From the slot the finger came down on towards the one it is on, stopped by a taken one, by the end of the part, and by `most`. */
export function stretch(free: readonly boolean[], start: number, now: number, most: number): Range {
  'worklet';
  const step = now < start ? -1 : 1;
  let end = start;
  while (end !== now && free[end + step] && Math.abs(end + step - start) < most) end += step;
  return step > 0 ? { from: start, to: end } : { from: end, to: start };
}

/** The pieces of a range on a grid, one for each row it touches. Columns count from 0. */
export function piecesOf(range: Range, columns: number, rows: number): ({ left: number; right: number } | null)[] {
  return Array.from({ length: rows }, (_, row) => {
    const left = Math.max(range.from, row * columns);
    const right = Math.min(range.to, row * columns + columns - 1);
    return left <= right ? { left: left - row * columns, right: right - row * columns } : null;
  });
}
