/** Where the light is on the edge of a button, and where the label is while it makes way for the tick. */

export type Rim = { width: number; height: number; radius: number };

/** Once round the edge, in points. */
export function lapOf({ width, height, radius }: Rim) {
  'worklet';
  return 2 * (width + height) - (8 - 2 * Math.PI) * radius;
}

/** The point `lap` times round the edge, clockwise from the left end of the top. Whole numbers are all the same place. */
export function pointAt(lap: number, { width, height, radius }: Rim) {
  'worklet';
  const across = width - 2 * radius;
  const down = height - 2 * radius;
  const bend = (Math.PI / 2) * radius;
  let left = (lap - Math.floor(lap)) * lapOf({ width, height, radius });
  // Four times a straight and the corner after it. Each corner is a quarter circle round (cx, cy) that starts at `from`.
  const sides = [
    { straight: across, x: radius, y: 0, dx: 1, dy: 0, cx: width - radius, cy: radius, from: -Math.PI / 2 },
    { straight: down, x: width, y: radius, dx: 0, dy: 1, cx: width - radius, cy: height - radius, from: 0 },
    { straight: across, x: width - radius, y: height, dx: -1, dy: 0, cx: radius, cy: height - radius, from: Math.PI / 2 },
    { straight: down, x: 0, y: height - radius, dx: 0, dy: -1, cx: radius, cy: radius, from: Math.PI },
  ];
  for (const s of sides) {
    if (left <= s.straight) return { x: s.x + s.dx * left, y: s.y + s.dy * left };
    left -= s.straight;
    if (left <= bend) {
      const a = s.from + left / radius;
      return { x: s.cx + Math.cos(a) * radius, y: s.cy + Math.sin(a) * radius };
    }
    left -= bend;
  }
  return { x: radius, y: 0 };
}

/**
 * The label and the tick are on one drum. At 0 the label shows, at 1 the tick, at 2 the label again. Both answers are
 * in button heights from the middle, and -1 to 0 is the last bit of the turn before, for when it's asked to go again.
 */
export function drum(turn: number) {
  'worklet';
  const label = turn > 1 ? 2 - turn : -turn;
  const tick = turn > 1 ? 1 - turn : turn < 0 ? -1 - turn : 0;
  return { label, tick };
}
