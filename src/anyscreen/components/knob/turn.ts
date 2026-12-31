import { mod } from '../../foundation/math';

/** Degrees between the two ends of the scale. The gap is at the bottom. */
export const SWEEP = 270;
const WHOLE = (SWEEP / 180) * Math.PI;
/** Points a finger goes up for the whole scale when it goes in a straight line. */
const STROKE = 180;
/** Points beside the knob at which a straight finger moves it half as far. */
const FINER = 70;

/** What the finger is doing to the knob. All places are counted in points from the middle of it. */
export type Grip = {
  x: number;
  y: number;
  /** Where it took hold. */
  from: { x: number; y: number };
  /** It goes round with the finger. Otherwise up is more and down is less. */
  round: boolean;
  /** The finger has shown which of the two it means. */
  sure: boolean;
  /** How far it has gone round so far, in radians. */
  swept: number;
};

/** Held at the rim it goes round. Held in the middle there is nothing to go round, so it goes up and down. */
export function take(x: number, y: number, radius: number): Grip {
  'worklet';
  return { x, y, from: { x, y }, round: Math.hypot(x, y) > radius * 0.62, sure: false, swept: 0 };
}

/** What a point up or down is worth. Less and less beside the knob. */
function gain(x: number, radius: number) {
  'worklet';
  return 1 / (1 + Math.max(0, Math.abs(x) - radius) / FINER);
}

/**
 * The finger has moved to `x, y`. Returns the grip as it is now, and how far the knob turns, as a share of its scale.
 * It only ever adds what the last movement was worth, so it never jumps when the finger turns out to mean the other thing.
 */
export function follow(grip: Grip, x: number, y: number, radius: number): { grip: Grip; by: number } {
  'worklet';
  const out = Math.hypot(x, y);
  // Close to the middle a tiny move is a large angle, so wait until the finger is out again.
  const steady = Math.min(out, Math.hypot(grip.x, grip.y)) > radius * 0.3;
  const angle = steady ? mod(Math.atan2(y, x) - Math.atan2(grip.y, grip.x) + Math.PI, 2 * Math.PI) - Math.PI : 0;
  const by = grip.round ? angle / WHOLE : ((grip.y - y) / STROKE) * gain(x, radius);

  // Far out, sideways is a wish for finer control and not a way round.
  const next = { ...grip, x, y, swept: grip.swept + (grip.round || (out > radius * 0.6 && out < radius * 2.2) ? angle : 0) };
  if (grip.sure) return { grip: next, by };

  const { from } = grip;
  if (grip.round && Math.hypot(x - from.x, y - from.y) > 16) {
    // More outwards than round: a straight line.
    const began = Math.hypot(from.x, from.y);
    next.round = (Math.abs(next.swept) * (began + out)) / 2 > Math.abs(out - began);
    next.sure = true;
  } else if (!grip.round && Math.abs(next.swept) > 1.2) {
    next.round = true;
    next.sure = true;
  }
  return { grip: next, by };
}

/** The speed of a finger that lets go, as a share of the scale per second. */
export function thrown({ x, y, round }: Grip, velocityX: number, velocityY: number, radius: number) {
  'worklet';
  if (!round) return (-velocityY / STROKE) * gain(x, radius);
  return (x * velocityY - y * velocityX) / Math.max(x * x + y * y, radius * radius * 0.25) / WHOLE;
}
