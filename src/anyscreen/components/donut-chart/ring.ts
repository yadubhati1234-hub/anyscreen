export const TAU = 2 * Math.PI;

/** A part of the ring, in radians clockwise from the top. */
export type Span = { from: number; to: number };

/** One span for each value, in proportion, once round the ring. */
export function spansOf(values: readonly number[]): Span[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0) || 1;
  let at = 0;
  return values.map((v) => {
    const from = at;
    at += (Math.max(0, v) / total) * TAU;
    return { from, to: at };
  });
}

/** Which span a place on the ring is in. The place may lie any number of turns away. */
export function indexAt(at: number, spans: readonly Span[]) {
  'worklet';
  const inside = ((at % TAU) + TAU) % TAU;
  for (let i = 0; i < spans.length; i++) if (inside < spans[i].to) return i;
  return spans.length - 1;
}

/** How far a place is inside a span, in radians. Below 0 it is outside. */
export function depthIn(at: number, { from, to }: Span) {
  'worklet';
  const inside = ((at % TAU) + TAU) % TAU;
  // The place just before the top is next to the first span, though it is a whole turn away from it.
  const depth = (p: number) => Math.min(p - from, to - p);
  return Math.max(depth(inside), depth(inside - TAU), depth(inside + TAU));
}

/** The closest place to `at` that is clear of the borders, so that nobody has to guess which of two is meant. */
export function clearOf(at: number, spans: readonly Span[], room: number) {
  'worklet';
  const turns = Math.floor(at / TAU) * TAU;
  const { from, to } = spans[indexAt(at, spans)];
  const pad = Math.min(room, (to - from) / 2);
  return turns + Math.min(to - pad, Math.max(from + pad, at - turns));
}

/** The same place on the ring as `to`, as few turns away from `at` as possible. */
export function shortest(at: number, to: number) {
  'worklet';
  return to + Math.round((at - to) / TAU) * TAU;
}

const point = (centre: number, r: number, a: number) => {
  'worklet';
  return `${(centre + r * Math.sin(a)).toFixed(2)} ${(centre - r * Math.cos(a)).toFixed(2)}`;
};

/**
 * A piece of the ring as the `d` of an SVG path. The gap to its neighbours is equally wide from the inner to the outer edge, and
 * the corners are round, but no rounder than a narrow piece allows.
 */
export function piece(centre: number, inner: number, outer: number, { from, to }: Span, gap: number, corner: number) {
  'worklet';
  const g = gap / 2;
  if (to - from > TAU - 0.001) {
    const half = (r: number, sweep: number) => `M${point(centre, r, 0)}A${r} ${r} 0 1 ${sweep} ${point(centre, r, Math.PI)}A${r} ${r} 0 1 ${sweep} ${point(centre, r, 0)}Z`;
    return half(outer, 1) + half(inner, 0);
  }
  const s = Math.sin(Math.min(Math.PI / 2, (to - from) / 2));
  const c = Math.max(0, Math.min(corner, (outer - inner) / 2, s > 0.999 ? corner : (s * inner - g) / (1 - s)));
  const over = Math.asin(Math.min(1, (g + c) / (outer - c)));
  const under = Math.min((to - from) / 2, Math.asin(Math.min(1, (g + c) / (inner + c))));
  const top = Math.sqrt((outer - c) ** 2 - (g + c) ** 2);
  const foot = Math.sqrt(Math.max(0, (inner + c) ** 2 - (g + c) ** 2));
  /** Along the edge of the piece: `along` it from the centre, and half a gap to the side. */
  const side = (a: number, along: number, way: number) => {
    const x = centre + along * Math.sin(a) + way * g * Math.cos(a);
    const y = centre - along * Math.cos(a) + way * g * Math.sin(a);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const wide = to - from - 2 * over > Math.PI ? 1 : 0;
  const wideIn = to - from - 2 * under > Math.PI ? 1 : 0;
  const round = `A${c.toFixed(2)} ${c.toFixed(2)} 0 0 1 `;
  return (
    `M${point(centre, outer, from + over)}A${outer} ${outer} 0 ${wide} 1 ${point(centre, outer, to - over)}` +
    `${round}${side(to, top, -1)}L${side(to, foot, -1)}${round}${point(centre, inner, to - under)}` +
    `A${inner} ${inner} 0 ${wideIn} 0 ${point(centre, inner, from + under)}${round}${side(from, foot, 1)}L${side(from, top, 1)}${round}${point(centre, outer, from + over)}Z`
  );
}
