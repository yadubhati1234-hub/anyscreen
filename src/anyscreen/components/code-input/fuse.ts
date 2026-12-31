import { mix, progress } from '../../foundation/math';

/** Where the cells are, in points. `left` is the edge of the first one. */
export type Cells = { left: number; width: number; gap: number };

export type Seams = {
  /** Radius of the corners that face another cell. */
  corner: number;
  /** How far the middle of an edge has swollen towards its neighbour. */
  bulge: number;
  /** How deep the notch between two cells still is. Half the height or more means they don't touch. */
  notch: number;
};

/** `fuse` runs from 0, six cells, to 1, one bar. The corners flatten, then the edges meet in the middle, then the notch fills. */
export function seams(fuse: number, gap: number, height: number, radius: number): Seams {
  'worklet';
  return {
    corner: mix(radius, radius * 0.32, progress(fuse, 0, 0.34)),
    bulge: (gap / 2) * progress(fuse, 0.3, 0.5),
    notch: fuse < 0.5 ? height : (height / 2) * (1 - progress(fuse, 0.5, 1)) ** 2,
  };
}

/** Closes the gap ahead of the seam, so that nothing is pulled across once the edges have met. */
export function cellsAt(full: number, count: number, gap: number, fuse: number, whole: number): Cells {
  'worklet';
  const rest = (full - (count - 1) * gap) / count;
  const now = gap * (1 - progress(fuse, 0.16, 0.62));
  const width = mix(rest, (full - (count - 1) * now) / count, whole);
  return { left: (full - count * width - (count - 1) * now) / 2, width, gap: now };
}

/** The outline of all cells, one closed shape each, or a single one once they have met. `inset` moves it inwards. */
export function outline(cells: Cells, count: number, height: number, radius: number, s: Seams, dips: readonly number[], inset = 0) {
  'worklet';
  const { left, width, gap } = cells;
  const n = (v: number) => Math.round(v * 100) / 100;
  const at = (i: number) => left + i * (width + gap);
  const top = inset;
  const bottom = height - inset;
  const middle = height / 2;
  const joined = s.notch < middle;

  // Down the right side of cell i: a corner, an edge that may swell, a corner. The left side is the same, turned round.
  const side = (x: number, out: number, r: number, bulge: number, dy: number) => {
    const c = r * 0.448;
    const [a, b] = out > 0 ? [top, bottom] : [bottom, top];
    const down = out > 0 ? 1 : -1;
    return (
      `L${n(x - out * r)} ${n(a + dy)}C${n(x - out * c)} ${n(a + dy)} ${n(x)} ${n(a + down * c + dy)} ${n(x)} ${n(a + down * r + dy)}` +
      `C${n(x + out * bulge)} ${n(a + down * (r + height * 0.18) + dy)} ${n(x + out * bulge)} ${n(b - down * (r + height * 0.18) + dy)} ${n(x)} ${n(b - down * r + dy)}` +
      `C${n(x)} ${n(b - down * c + dy)} ${n(x - out * c)} ${n(b + dy)} ${n(x - out * r)} ${n(b + dy)}`
    );
  };

  if (!joined) {
    let path = '';
    for (let i = 0; i < count; i++) {
      const l = at(i) + inset;
      const r = at(i) + width - inset;
      const first = i === 0;
      const last = i === count - 1;
      path += `M${n((l + r) / 2)} ${n(top + dips[i])}`;
      path += side(r, 1, (last ? radius : s.corner) - inset, last ? 0 : s.bulge, dips[i]);
      path += `${side(l, -1, (first ? radius : s.corner) - inset, first ? 0 : s.bulge, dips[i])}Z`;
    }
    return path;
  }

  // The deeper the notch, the narrower: a drop's neck widens as it fills.
  const depth = s.notch / middle;
  const reach = Math.min(width * 0.42, mix(width * 0.36, s.corner + gap / 2, depth));
  const steep = reach * mix(0.5, 0.06, depth);
  let path = `M${n(left + width / 2)} ${n(top)}`;
  for (let i = 0; i < count - 1; i++) {
    const x = at(i) + width + gap / 2;
    const d = top + s.notch;
    path += `L${n(x - reach)} ${n(top)}C${n(x - steep)} ${n(top)} ${n(x - steep)} ${n(d)} ${n(x)} ${n(d)}C${n(x + steep)} ${n(d)} ${n(x + steep)} ${n(top)} ${n(x + reach)} ${n(top)}`;
  }
  path += side(at(count - 1) + width - inset, 1, radius - inset, 0, 0);
  for (let i = count - 2; i >= 0; i--) {
    const x = at(i) + width + gap / 2;
    const d = bottom - s.notch;
    path += `L${n(x + reach)} ${n(bottom)}C${n(x + steep)} ${n(bottom)} ${n(x + steep)} ${n(d)} ${n(x)} ${n(d)}C${n(x - steep)} ${n(d)} ${n(x - steep)} ${n(bottom)} ${n(x - reach)} ${n(bottom)}`;
  }
  return `${path}${side(left + inset, -1, radius - inset, 0, 0)}Z`;
}

