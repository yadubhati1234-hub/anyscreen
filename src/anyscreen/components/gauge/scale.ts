/**
 * A value's place on a scale with marks at equal distances, from 0 to 1. Marks such as 0, 5, 10, 50, 100, 500, 1000 give a scale
 * that is fine at the start and coarse at the end. Between two marks it is even.
 */
export function placeOf(value: number, marks: readonly number[]) {
  'worklet';
  const last = marks.length - 1;
  if (value <= marks[0]) return 0;
  for (let i = 0; i < last; i++) if (value < marks[i + 1]) return (i + (value - marks[i]) / (marks[i + 1] - marks[i])) / last;
  return 1;
}

export type Ticks = { count: number; /** Radians that the scale takes up, open at the bottom. */ sweep: number; centre: number; radius: number; short: number; long: number };

/**
 * All ticks as two SVG paths: those the value has passed and those ahead of it. They get longer towards the value, like grass that
 * something moves through, and `lean` moves the longest a little ahead of it or behind.
 */
export function ticksAt(place: number, lean: number, { count, sweep, centre, radius, short, long }: Ticks) {
  'worklet';
  let passed = '';
  let ahead = '';
  for (let i = 0; i < count; i++) {
    const at = i / (count - 1);
    const a = (at - 0.5) * sweep;
    const far = (at - place - lean) * 13;
    const inner = radius - short - (long - short) * Math.exp(-far * far);
    const [x, y] = [Math.sin(a), -Math.cos(a)];
    const piece = `M${(centre + x * inner).toFixed(1)} ${(centre + y * inner).toFixed(1)}L${(centre + x * radius).toFixed(1)} ${(centre + y * radius).toFixed(1)}`;
    if (at <= place + 0.0001) passed += piece;
    else ahead += piece;
  }
  return { passed: passed || 'M0 0', ahead: ahead || 'M0 0' };
}
