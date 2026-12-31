export type Ends = { y1: number; y2: number };

/** The line nearest to a height at `t` of the way from left to right. The held one stays until another is nearer by `hold`. */
export function nearestLine(lines: readonly Ends[], t: number, y: number, held: number, hold = 4): number {
  'worklet';
  let best = -1;
  let least = Infinity;
  for (let i = 0; i < lines.length; i++) {
    const far = Math.abs(lines[i].y1 + (lines[i].y2 - lines[i].y1) * t - y) - (i === held ? hold : 0);
    if (far < least) [best, least] = [i, far];
  }
  return best;
}

/** The middle of a line that runs from x1 to x2, moved up by `off` at a right angle to it, and how far it leans, in radians. */
export function alongside(x1: number, y1: number, x2: number, y2: number, off: number): { x: number; y: number; lean: number } {
  'worklet';
  const lean = Math.atan2(y2 - y1, x2 - x1);
  return { x: (x1 + x2) / 2 + Math.sin(lean) * off, y: (y1 + y2) / 2 - Math.cos(lean) * off, lean };
}
