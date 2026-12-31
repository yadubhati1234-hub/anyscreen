/** Which letters and which grey a name gets, where the discs of a group stand, and what is cut out of them. */

/** First letters of the first and the last word. */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return ends.map((w) => [...w][0].toLocaleUpperCase()).join('');
}

/** The same name always gives the same whole number below `n`. */
export function stepOf(name: string, n: number) {
  let sum = 2166136261;
  for (const char of name.trim().toLowerCase()) sum = Math.imul(sum ^ char.codePointAt(0)!, 16777619) >>> 0;
  // The low bits of this sum hardly change between names that end alike.
  return ((sum ^ (sum >>> 15)) >>> 0) % n;
}

/** A disc of radius `r` round `c, c`, without the part that a disc of radius `bite` at `x, y` from its middle covers. */
export function moon(c: number, r: number, x: number, y: number, bite: number) {
  'worklet';
  const whole = `M${c - r} ${c}A${r} ${r} 0 1 1 ${c + r} ${c}A${r} ${r} 0 1 1 ${c - r} ${c}Z`;
  const apart = Math.hypot(x, y);
  if (bite <= 0 || apart >= r + bite) return whole;
  if (apart + r <= bite) return '';
  // Inside, it is a hole, and runs the other way round.
  if (apart + bite <= r) {
    return `${whole}M${c + x - bite} ${c + y}a${bite} ${bite} 0 1 0 ${2 * bite} 0a${bite} ${bite} 0 1 0 ${-2 * bite} 0Z`;
  }
  const along = (apart * apart + r * r - bite * bite) / (2 * apart);
  const out = Math.sqrt(Math.max(0, r * r - along * along));
  const ux = x / apart;
  const uy = y / apart;
  const a = `${c + ux * along - uy * out} ${c + uy * along + ux * out}`;
  const b = `${c + ux * along + uy * out} ${c + uy * along - ux * out}`;
  const outer = along > 0 ? 1 : 0;
  const inner = along > apart ? 1 : 0;
  return `M${a}A${r} ${r} 0 ${outer} 1 ${b}A${bite} ${bite} 0 ${inner} 0 ${a}Z`;
}

/** How much of a disc the next one covers. */
export const OVERLAP = 0.26;

/** How many faces show at rest, and how many people are behind the "+4". It never says "+1", which would take as much room as the face. */
export function restOf(people: number, max: number) {
  const faces = people <= Math.max(1, max) ? people : Math.max(1, max - 1);
  return { faces, more: people - faces, width: (discs: number, size: number) => size * (1 + (discs - 1) * (1 - OVERLAP)) };
}

/**
 * Where people stand when a group is fanned out: side by side if there is room, closer if not. It begins where the group
 * begins and moves left as far as it has to. If they would stand closer than a finger can tell apart, the last ones stay behind the "+4".
 */
export function fanOf(people: number, size: number, left: number, room: number, margin = 20) {
  const wide = room - 2 * margin - size;
  const least = Math.max(30, size * 0.6);
  const fit = Math.floor(wide / least) + 1;
  const faces = people <= fit ? people : fit - 1;
  const discs = faces < people ? faces + 1 : faces;
  const step = Math.min(size * 1.14, wide / Math.max(1, discs - 1));
  const total = (discs - 1) * step + size;
  const start = Math.min(Math.max(left, margin), room - margin - total);
  return { faces, discs, step, start: start - left, total };
}

/** Whoever is under the finger, or -1 beside the group. */
export function under(x: number, start: number, step: number, size: number, faces: number) {
  'worklet';
  const i = Math.round((x - start - size / 2) / step);
  if (i < -1 || i > faces) return -1;
  return Math.min(faces - 1, Math.max(0, i));
}
