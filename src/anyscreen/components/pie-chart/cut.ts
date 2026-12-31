export type Cut = {
  /** Where the slice begins and ends, in radians from the top, clockwise. */
  from: number;
  to: number;
  /** The way out for it: a step of 1 from the middle of the pie. */
  way: { x: number; y: number };
  share: number;
};

/** Cuts a pie into slices as large as `values`, the first one starting at the top. */
export function cut(values: readonly number[]): Cut[] {
  const whole = values.reduce((sum, v) => sum + v, 0);
  let done = 0;
  return values.map((value) => {
    const from = (done / whole) * 2 * Math.PI;
    done += value;
    const to = (done / whole) * 2 * Math.PI;
    const middle = (from + to) / 2;
    return { from, to, way: { x: Math.sin(middle), y: -Math.cos(middle) }, share: value / whole };
  });
}

/** Which slice is `x` to the right of the middle and `y` below it, or -1 outside a pie of this radius. */
export function sliceAt(cuts: readonly Cut[], x: number, y: number, radius: number) {
  'worklet';
  if (Math.hypot(x, y) > radius) return -1;
  const turn = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
  return cuts.findIndex((c) => turn >= c.from && turn < c.to);
}

/** The outline of a slice, `margin` smaller on every side. A round stroke of nearly twice that around it gives it soft corners. */
export function outline({ from, to, way }: Cut, centre: number, radius: number, margin: number) {
  const r = radius - margin;
  if (to - from > 2 * Math.PI - 1e-6) return `M${centre} ${centre - r}A${r} ${r} 0 1 1 ${centre - 0.01} ${centre - r}Z`;
  const tip = margin / Math.sin((to - from) / 2);
  const lean = Math.asin(margin / r);
  const at = (turn: number) => `${(centre + Math.sin(turn) * r).toFixed(2)} ${(centre - Math.cos(turn) * r).toFixed(2)}`;
  const long = to - from - 2 * lean > Math.PI ? 1 : 0;
  return `M${(centre + way.x * tip).toFixed(2)} ${(centre + way.y * tip).toFixed(2)}L${at(from + lean)}A${r} ${r} 0 ${long} 1 ${at(to - lean)}Z`;
}
