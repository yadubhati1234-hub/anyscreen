import { mod } from '../../foundation/math';

/**
 * A drum lying on its side, seen straight on by an eye `eye` points in front of it. Angles are
 * measured from the front, and `y` from the middle, both growing downwards.
 */
export type Drum = { half: number; radius: number; eye: number };

/** The drum that looks `height` tall. It is a little thicker than it looks, because the eye can't see round to its widest part. */
export function drumOf(height: number, eye: number): Drum {
  const half = height / 2;
  const t = half / eye;
  return { half, radius: half * (t + Math.sqrt(1 + t * t)), eye };
}

/** Where a point on the surface appears, and how much smaller it looks for being further away. */
export function onScreen({ radius, eye }: Drum, angle: number) {
  'worklet';
  const scale = eye / (eye + radius * (1 - Math.cos(angle)));
  return { y: radius * Math.sin(angle) * scale, scale };
}

/** Beyond this the surface falls away faster than a fingertip can follow. */
const REACH = Math.PI / 3;

/** The angle of the surface under a finger at `y`. Past `REACH` the finger pulls the drum round like a cord. */
export function underFinger(drum: Drum, y: number) {
  'worklet';
  const { radius, eye } = drum;
  const edge = onScreen(drum, REACH).y;
  if (Math.abs(y) > edge) return Math.sign(y) * (REACH + (Math.abs(y) - edge) / radius);
  // The line of sight through `y` meets the drum `depth` behind its nearest point.
  const u = y / eye;
  const b = radius - u * u * eye;
  const depth = (b - Math.sqrt(b * b - (u * u + 1) * u * u * eye * eye)) / (u * u + 1);
  return Math.atan2(u * (eye + depth), radius - depth);
}

/** Where the strip light lies on the drum, as a share of the way from its middle to its top edge. See `Lacquer`. */
const STRIP = 0.74;

/**
 * The angle from one number to the next: about a third more than their size, and then exactly as much
 * as it takes for the strip light to fall between two of them, so that at rest it never crosses one out.
 */
export function spacing(drum: Drum, size: number) {
  const strip = underFinger(drum, STRIP * drum.half);
  const between = Math.max(1, Math.round((strip * drum.radius) / (size * 1.33) - 0.5));
  return strip / (between + 0.5);
}

/** The longest a throw can last, in seconds, however hard it is. */
export const LONGEST = 1.5;
/** How a throw slows down: `left ** FRICTION` of the way still to go. 2 is dry friction alone, 3 is a drum in oil. */
export const FRICTION = 2.6;

/** How many steps a throw at `speed` steps per second runs on. */
export function coast(speed: number) {
  'worklet';
  const pace = Math.abs(speed);
  return (speed * LONGEST * (pace / (pace + 6))) / FRICTION;
}

/** The place nearest to `at` on an endless strip that shows entry `index` of a loop of `length`. */
export function sameLap(at: number, index: number, length: number) {
  const ahead = mod(index - at, length);
  return at + (ahead > length / 2 ? ahead - length : ahead);
}
