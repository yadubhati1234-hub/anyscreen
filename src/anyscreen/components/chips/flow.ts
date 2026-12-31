export type Place = { x: number; y: number; width: number };

/**
 * Lays chips out from the start, and begins a new row when the next one doesn't fit in `room`. With `room` at Infinity they
 * all stay on one row. Also gives the size of the whole.
 */
export function flow(widths: readonly number[], room: number, height: number, gap: number) {
  const places: Place[] = [];
  let x = 0;
  let y = 0;
  let widest = 0;
  for (const natural of widths) {
    const width = Math.min(natural, room);
    if (x > 0 && x + width > room) {
      x = 0;
      y += height + gap;
    }
    places.push({ x, y, width });
    widest = Math.max(widest, x + width);
    x += width + gap;
  }
  return { places, width: widest, height: widths.length ? y + height : 0 };
}

/** The distance from a spot to the furthest corner, so how far colour has to run to cover the chip. */
export function reachOf(x: number, y: number, width: number, height: number) {
  'worklet';
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}
