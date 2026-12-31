import { clamp, mix } from '../../foundation/math';

/** The outline of the filling, in a straight channel and in a round one, and how it runs while nobody knows how much there is. */

/** From where to where the channel is filled, as shares of its length. */
export type Run = { tail: number; head: number };

/** How much of the channel the bead takes, at rest and at full speed. */
const SHORT = 0.16;
const LONG = 0.34;

/** The bead in a straight channel: there and back while `turn` goes from 0 to 1, slow at both ends and drawn out between them. */
export function beadAlong(turn: number): Run {
  'worklet';
  const phase = turn * 2 * Math.PI;
  const middle = (1 - Math.cos(phase)) / 2;
  const length = mix(SHORT, LONG, Math.sin(phase) ** 2);
  const tail = middle * (1 - length);
  return { tail, head: tail + length };
}

/** The bead in a round channel: once round, slow over the top and fast through the bottom, as if it had weight. */
export function beadRound(turn: number): Run {
  'worklet';
  const phase = turn * 2 * Math.PI;
  const middle = turn - (0.62 / (2 * Math.PI)) * Math.sin(phase);
  const length = mix(SHORT * 0.7, LONG, (1 - Math.cos(phase)) / 2);
  return { tail: middle - length / 2, head: middle + length / 2 };
}

/**
 * Bead or filling, or anything between: `known` runs from 0 to 1 when a value arrives, while the bead goes on moving.
 * `start` is where the filling begins. In a round channel it is a whole number of turns, the next one ahead of the bead.
 */
export function between(bead: Run, value: number, known: number, start: number): Run {
  'worklet';
  const tail = mix(bead.tail, start, known);
  return { tail, head: Math.max(tail, mix(bead.head, start + value, known)) };
}

/** `x` to `x + length`, `tall` high. `bulge` is how far the front stands out, as a share of half the height. */
export function barPath(x: number, length: number, top: number, tall: number, bulge: number) {
  'worklet';
  if (length < 0.2) return '';
  // Less than a drop is a smaller drop.
  const h = tall * Math.min(1, Math.sqrt(length / tall));
  const r = h / 2;
  const back = Math.min(r, length / 2);
  const front = Math.min(r * bulge, length / 2);
  const y = top + (tall - h) / 2;
  return `M${x + back} ${y}H${x + length - front}A${front} ${r} 0 0 1 ${x + length - front} ${y + h}H${x + back}A${back} ${r} 0 0 1 ${x + back} ${y}Z`;
}

/** The same bent round `c, c`, from the top clockwise. `radius` is to the middle of the channel, `half` half its thickness. */
export function ringPath(c: number, radius: number, half: number, { tail, head }: Run, bulge: number) {
  'worklet';
  const around = 2 * Math.PI * radius;
  const length = clamp(head - tail, 0, 1) * around;
  if (length < 0.2) return '';
  const whole = length / around;
  const t = half * Math.min(1, Math.sqrt(length / (2 * half)));
  const back = Math.min(t, length / 2);
  const front = Math.min(t * bulge, length / 2);
  // Towards the end the front runs in under the back, or a notch would be left between the two round ends.
  const close = clamp((whole - 0.965) / 0.035, 0, 1) * (back + front);
  const from = tail * 2 * Math.PI + back / radius;
  const to = tail * 2 * Math.PI + (length - front + close) / radius;
  const large = to - from > Math.PI ? 1 : 0;
  const at = (angle: number, r: number) => {
    'worklet';
    return `${(c + Math.sin(angle) * r).toFixed(2)} ${(c - Math.cos(angle) * r).toFixed(2)}`;
  };
  const deg = 180 / Math.PI;
  const sweep = Math.max(0, to - from);
  // An arc of nearly a whole turn is drawn in two, because its ends are too close together to say which way round it goes.
  const mid = from + sweep / 2;
  const over = sweep > 2 * Math.PI ? 1 : 0;
  const arc = (r: number, b: number, way: 0 | 1) => {
    'worklet';
    return large ? `A${r} ${r} 0 ${over} ${way} ${at(mid, r)}A${r} ${r} 0 ${over} ${way} ${at(b, r)}` : `A${r} ${r} 0 0 ${way} ${at(b, r)}`;
  };
  return (
    `M${at(from, radius + t)}${arc(radius + t, to, 1)}` +
    `A${front} ${t} ${to * deg} 0 1 ${at(to, radius - t)}` +
    `${arc(radius - t, from, 0)}A${back} ${t} ${from * deg} 0 1 ${at(from, radius + t)}Z`
  );
}
