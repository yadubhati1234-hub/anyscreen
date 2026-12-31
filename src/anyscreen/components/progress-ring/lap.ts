/** A piece of a circle as the `d` of an SVG path. `from` and `to` are turns, clockwise from the top. More than a whole one is drawn as one. */
export function lap(centre: number, radius: number, from: number, to: number) {
  'worklet';
  const end = Math.min(to, from + 0.9999);
  const point = (turn: number) => `${(centre + Math.sin(turn * 2 * Math.PI) * radius).toFixed(2)} ${(centre - Math.cos(turn * 2 * Math.PI) * radius).toFixed(2)}`;
  // In two halves, because one arc can't say which way round it goes when its ends meet.
  const half = (from + end) / 2;
  return `M${point(from)}A${radius} ${radius} 0 0 1 ${point(half)}A${radius} ${radius} 0 0 1 ${point(end)}`;
}
