/** How many of `count` tiles each value gets, so that together they are exactly `count`. Whoever lost most by rounding down gets one more. */
export function tilesFor(values: readonly number[], count: number): number[] {
  const sum = values.reduce((a, b) => a + b, 0) || 1;
  const exact = values.map((v) => (v / sum) * count);
  const tiles = exact.map(Math.floor);
  const left = count - tiles.reduce((a, b) => a + b, 0);
  [...exact.keys()]
    .sort((a, b) => exact[b] - tiles[b] - (exact[a] - tiles[a]) || a - b)
    .slice(0, left)
    .forEach((i) => {
      tiles[i]++;
    });
  return tiles;
}

/**
 * The tiles from `from` to `to` as the `d` of an SVG path, counted from the lower left, row by row. Each is drawn as a square whose
 * corners lie `round` inside, for a stroke of twice that. With `joined` at 1 each side that has a tile of the same part next to it
 * has reached over to it, so that all are one piece, and the outline is still on the grid.
 */
export function tilePath(from: number, to: number, columns: number, rows: number, pitch: number, gap: number, round: number, joined: number): string {
  'worklet';
  const inset = gap / 2 + round;
  const reach = inset * joined;
  const own = (i: number) => i >= from && i < to;
  let d = '';
  const box = (x: number, y: number, right: number, foot: number) => {
    d += `M${x.toFixed(2)} ${y.toFixed(2)}H${right.toFixed(2)}V${foot.toFixed(2)}H${x.toFixed(2)}Z`;
  };
  for (let i = from; i < to; i++) {
    const column = i % columns;
    const row = rows - 1 - Math.floor(i / columns);
    const [x, y, right, foot] = [column * pitch + inset, row * pitch + inset, (column + 1) * pitch - inset, (row + 1) * pitch - inset];
    const west = column > 0 && own(i - 1);
    const east = column < columns - 1 && own(i + 1);
    box(x - (west ? reach : 0), y, right + (east ? reach : 0), foot);
    if (!reach) continue;
    // Up and down as wide as the tile itself, and wider only where the tile across the corner belongs to them too.
    for (const by of [columns, -columns]) {
      if (!own(i + by)) continue;
      const [a, b] = [x - (west && own(i + by - 1) ? reach : 0), right + (east && own(i + by + 1) ? reach : 0)];
      if (by > 0) box(a, y - reach, b, y);
      else box(a, foot, b, foot + reach);
    }
  }
  return d || 'M-99 -99';
}
