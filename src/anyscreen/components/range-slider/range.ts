import { clamp, rubber, unresist } from '../../foundation/math';

/** What a finger has hold of: one end, or the whole range. */
export type Grip = 'from' | 'to' | 'both';

/** Both ends, counted in steps from the lowest value. Between two steps while they are held. */
export type Ends = { from: number; to: number };

export type Limits = {
  /** Steps from the lowest value to the highest. */
  count: number;
  /** The fewest steps there may be between the ends. */
  least: number;
  /** How far a finger can pull past the last step. */
  give: number;
};

/** An end is taken from `reach` around it, and from anywhere outside. In a narrow range the middle third stays the middle. */
export function gripAt(at: number, { from, to }: Ends, reach: number): Grip {
  'worklet';
  const near = Math.min(reach, (to - from) / 3);
  if (at < from + near) return 'from';
  return at > to - near ? 'to' : 'both';
}

/** The range after what is held was moved to `at`. An end that meets the other one takes it along. */
export function moved(grip: Grip, at: number, { from, to }: Ends, { count, least, give }: Limits): Ends {
  'worklet';
  if (grip === 'from') {
    const end = rubber(at, 0, count - least, give);
    return { from: end, to: Math.max(to, end + least) };
  }
  if (grip === 'to') {
    const end = rubber(at, least, count, give);
    return { from: Math.min(from, end - least), to: end };
  }
  const span = to - from;
  const start = rubber(at, 0, count - span, give);
  return { from: start, to: start + span };
}

/** Where the finger would have to be for the range as it is, so that it can be caught anywhere, also past an end. */
export function heldAt(grip: Grip, { from, to }: Ends, { count, least, give }: Limits) {
  'worklet';
  const [at, low, high] = grip === 'to' ? [to, least, count] : [from, 0, grip === 'from' ? count - least : count - (to - from)];
  const inside = clamp(at, low, high);
  return inside + unresist(at - inside, give);
}

/** The steps to come to rest on, for something let go `ahead` steps short of where it was heading. */
export function landed(grip: Grip, ahead: number, { from, to }: Ends, { count, least }: Limits): Ends {
  'worklet';
  if (grip === 'from') {
    const end = clamp(Math.round(from + ahead), 0, count - least);
    return { from: end, to: clamp(Math.round(to), end + least, count) };
  }
  if (grip === 'to') {
    const end = clamp(Math.round(to + ahead), least, count);
    return { from: clamp(Math.round(from), 0, end - least), to: end };
  }
  const span = Math.round(to - from);
  const start = clamp(Math.round(from + ahead), 0, count - span);
  return { from: start, to: start + span };
}

/** Where two texts of the given widths begin, each under its own end, pushed apart by `gap` and kept inside `width`. */
export function apart(from: number, to: number, first: number, second: number, width: number, gap: number): [number, number] {
  'worklet';
  const over = Math.max(0, from + first / 2 + gap - (to - second / 2)) / 2;
  const left = clamp(from - first / 2 - over, 0, width - first - gap - second);
  const right = clamp(to - second / 2 + over, left + first + gap, width - second);
  return [Math.min(left, right - gap - first), right];
}
