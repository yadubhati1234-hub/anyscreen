/** The two sides of a layer at every sample: where it begins and where it ends, across the stream. */
export type Banks = { near: number[]; far: number[] };

/** A value between two points in time, on a smooth line through all of them. */
function smooth(values: readonly number[], t: number): number {
  const last = values.length - 1;
  const at = (i: number) => values[Math.min(last, Math.max(0, i))];
  const k = Math.min(last - 1, Math.max(0, Math.floor(t)));
  const f = t - k;
  const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  return Math.max(0, b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
}

/** Each value evened out a little with its two neighbours, `times` over. What comes in is still what goes out, all in all. */
export function calmed(values: readonly number[], times: number): readonly number[] {
  if (times <= 0) return values;
  const at = (i: number) => values[Math.min(values.length - 1, Math.max(0, i))];
  return calmed(values.map((v, i) => (at(i - 1) + 2 * v + at(i + 1)) / 4), times - 1);
}

/** Layers side by side around the middle of `room`, which the widest place fills. */
export function banksOf(layers: readonly (readonly number[])[], samples: number, start: number, room: number, calm = 0): Banks[] {
  const count = layers[0].length;
  const wide = layers.map((raw) => calmed(raw, calm)).map((values) => Array.from({ length: samples }, (_, s) => smooth(values, (s / (samples - 1)) * (count - 1))));
  const sums = Array.from({ length: samples }, (_, s) => wide.reduce((sum, w) => sum + w[s], 0));
  const scale = room / Math.max(1e-9, ...sums);
  const banks: Banks[] = layers.map(() => ({ near: [], far: [] }));
  for (let s = 0; s < samples; s++) {
    let x = start + (room - sums[s] * scale) / 2;
    for (let k = 0; k < layers.length; k++) {
      banks[k].near.push(x);
      x += wide[k][s] * scale;
      banks[k].far.push(x);
    }
  }
  return banks;
}

/** How far the stream has parted at `y`, when it is parted at `middle`: 1 there, and nothing from about twice `reach` on. */
export function parted(y: number, middle: number, reach: number): number {
  'worklet';
  const far = (y - middle) / reach;
  return Math.exp(-far * far);
}

/** A layer as the `d` of an SVG path, its samples `step` apart from top to bottom, and pushed aside by `push` where the stream is parted. */
export function layerPath({ near, far }: Banks, step: number, push: number, middle: number, reach: number): string {
  'worklet';
  const last = near.length - 1;
  const aside = near.map((_, s) => push * parted(s * step, middle, reach));
  // Smooth through the points halfway between two samples, with the samples as handles.
  let there = `M${(near[0] + aside[0]).toFixed(1)} 0`;
  let back = '';
  for (let s = 1; s <= last; s++) {
    const y = s * step;
    const to = s < last ? 0.5 : 0;
    const mid = (side: readonly number[]) => side[s] + aside[s] + (s < last ? (side[s + 1] + aside[s + 1] - side[s] - aside[s]) * to : 0);
    there += `Q${(near[s] + aside[s]).toFixed(1)} ${y.toFixed(1)} ${mid(near).toFixed(1)} ${(y + step * to).toFixed(1)}`;
    const up = last - s;
    const end = up > 0 ? 0.5 : 0;
    const turn = far[up] + aside[up] + (up > 0 ? (far[up - 1] + aside[up - 1] - far[up] - aside[up]) * end : 0);
    back += `Q${(far[up] + aside[up]).toFixed(1)} ${(up * step).toFixed(1)} ${turn.toFixed(1)} ${((up - end) * step).toFixed(1)}`;
  }
  return `${there}L${(far[last] + aside[last]).toFixed(1)} ${(last * step).toFixed(1)}${back}Z`;
}

/** Where a layer is widest, as a sample, away from both ends. Its name stands there. */
export function widest({ near, far }: Banks, margin: number): number {
  let best = margin;
  for (let s = margin; s < near.length - margin; s++) if (far[s] - near[s] > far[best] - near[best]) best = s;
  return best;
}
