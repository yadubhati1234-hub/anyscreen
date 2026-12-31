const round = (v: number) => {
  'worklet';
  return Math.round(v * 10) / 10;
};

/** How steep a line is at each of its points, so that it never swings past one. */
function slopes(ys: readonly number[]) {
  'worklet';
  const n = ys.length;
  const m: number[] = [];
  for (let i = 0; i < n; i++) {
    const before = i > 0 ? ys[i] - ys[i - 1] : ys[1] - ys[0];
    const after = i < n - 1 ? ys[i + 1] - ys[i] : before;
    m.push(before * after <= 0 ? 0 : (2 * before * after) / (before + after));
  }
  return m;
}

/** A smooth line through points that stand `step` apart, starting at `x`, as the `d` of an SVG path. */
export function linePath(ys: readonly number[], x: number, step: number) {
  'worklet';
  const m = slopes(ys);
  let d = `M${round(x)} ${round(ys[0])}`;
  for (let i = 0; i < ys.length - 1; i++) {
    const at = x + i * step;
    d += `C${round(at + step / 3)} ${round(ys[i] + m[i] / 3)} ${round(at + (step * 2) / 3)} ${round(ys[i + 1] - m[i + 1] / 3)} ${round(at + step)} ${round(ys[i + 1])}`;
  }
  return d;
}

/** Where that line is at `i`, which may lie between two points. */
export function lineAt(ys: readonly number[], i: number) {
  'worklet';
  const last = ys.length - 1;
  const k = Math.min(last - 1, Math.max(0, Math.floor(i)));
  const t = Math.min(1, Math.max(0, i - k));
  const m = slopes(ys.slice(Math.max(0, k - 1), k + 3));
  const o = k > 0 ? 1 : 0;
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * m[o] + (3 * t2 - 2 * t3) * ys[k + 1] + (t3 - t2) * m[o + 1];
}

/** The same line drawn with `count` points. The first and the last stay what they are. */
export function resample(ys: readonly number[], count: number) {
  return Array.from({ length: count }, (_, i) => lineAt(ys, (i / (count - 1)) * (ys.length - 1)));
}
