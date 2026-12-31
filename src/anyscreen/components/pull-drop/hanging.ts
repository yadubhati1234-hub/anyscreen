import { mix } from '../../foundation/math';
import { type Skin, skin, tail, touch } from './liquid';

/** Radius of the ball, and half the width of the place it hangs from. Everything else about the drop follows from these. */
export const BALL = 20;
export const BASE = 30;
/** The neck lets go when it is this thin, in half points. */
const THREAD = 0.6;

/**
 * The drop, from one number: how far its lowest point is from the edge. The skin always starts `BASE` to each side, which
 * makes a flat swelling of the first few points, a hanging drop of the next, and a neck that thins from there on.
 */
export function hang(reach: number): Skin {
  'worklet';
  const bend = Math.max(0, (BASE * BASE) / reach + reach) / 2 - BALL;
  return skin(Infinity, BALL, reach - BALL, bend);
}

/** How far it can be pulled before the neck breaks. */
const SUM = BASE + BALL - THREAD;
export const BREAK = SUM + Math.sqrt(SUM * SUM - BASE * BASE);

/** `heal` runs from 0 to 1 after a loose ball has touched the edge again, while its skin grows back. */
export function hangingPath(x: number, reach: number, heal = 1) {
  'worklet';
  if (reach < 0.5) return '';
  const grown = hang(reach);
  const s = heal === 1 ? grown : skin(Infinity, BALL, reach - BALL, grown.bend * heal);
  const at = touch(s, BALL, reach - BALL);
  const large = at.along < reach - BALL ? 1 : 0;
  return (
    `M${x - s.out} -1V0A${s.bend} ${s.bend} 0 0 1 ${x - at.out} ${at.along}` +
    `A${BALL} ${BALL} 0 ${large} 0 ${x + at.out} ${at.along}A${s.bend} ${s.bend} 0 0 1 ${x + s.out} 0V-1`
  );
}

/** What stays on the edge after the break. The point is drawn in and its foot stays wide, like a ring in water. */
export function stubPath(x: number, reach: number) {
  'worklet';
  if (reach < 0.3) return '';
  return `M${x - BASE} -1V0A${BASE} ${reach} 0 0 1 ${x} ${reach}A${BASE} ${reach} 0 0 1 ${x + BASE} 0V-1`;
}

/**
 * The loose ball. `reach` is how far the point of its tail is from its centre. `tall` stretches it, and it gets as much
 * narrower as it gets taller, because there is always the same amount of it.
 */
export function ballPath(x: number, y: number, reach: number, tall: number) {
  'worklet';
  const s = tail(BALL, reach);
  const at = touch(s, BALL, 0);
  const wide = 1 / tall;
  const ball = `${BALL * wide} ${BALL * tall}`;
  if (at.out < 0.05) return `M${x} ${y - BALL * tall}a${ball} 0 1 0 0.01 0Z`;
  const skinned = `${s.bend * wide} ${s.bend * tall}`;
  return (
    `M${x} ${y - reach * tall}A${skinned} 0 0 1 ${x - at.out * wide} ${y - at.along * tall}` +
    `A${ball} 0 1 0 ${x + at.out * wide} ${y - at.along * tall}A${skinned} 0 0 1 ${x} ${y - reach * tall}Z`
  );
}

/** The ball run out over a surface at `floor`. `wide` is half its width, and it gets thinner by as much as it gets wider. */
export function puddle(wide: number) {
  'worklet';
  const under = BALL * Math.max(0, 1 - (wide / BALL - 1) * 2.2);
  return { under, over: Math.max(0.6, (2 * BALL * BALL) / wide - under) };
}
export function puddlePath(x: number, floor: number, wide: number) {
  'worklet';
  const { under, over } = puddle(wide);
  const y = floor - under;
  return `M${x - wide} ${y}A${wide} ${over} 0 0 1 ${x + wide} ${y}A${wide} ${under} 0 0 1 ${x - wide} ${y}Z`;
}

/**
 * Light that has gone through the ball gathers in a bow on the side away from the lamp, down and to the right. `side` is
 * 1 for a drawing the right way up, and -1 for one that is turned over.
 */
export function bowPath(x: number, y: number, tall: number, side: 1 | -1) {
  'worklet';
  const [rx, ry] = [(BALL - 5.5) / tall, (BALL - 5.5) * tall];
  const at = (angle: number) => {
    'worklet';
    return `${x + rx * Math.cos(angle)} ${y + side * ry * Math.sin(angle)}`;
  };
  return `M${at(0.12)}A${rx} ${ry} 0 0 ${side > 0 ? 1 : 0} ${at(1.5)}`;
}

/** `hex` with `t` of `other` in it. */
export function blend(hex: string, other: string, t: number) {
  const channels = (h: string) => {
    const long = h.length === 4 ? h.replace(/[0-9a-f]/gi, '$&$&') : h;
    return [1, 3, 5].map((i) => parseInt(long.slice(i, i + 2), 16));
  };
  const to = channels(other);
  return `#${channels(hex).map((c, i) => Math.round(mix(c, to[i], t)).toString(16).padStart(2, '0')).join('')}`;
}

/** A drop that rises out of the water stops here, however far the list is pulled. */
export function risen(centre: number) {
  'worklet';
  const over = centre - (BREAK - BALL);
  return over > 0 ? BREAK - BALL + 10 * (1 - Math.exp(-over / 40)) : centre;
}

/** The drop stays a little short of the list that is being pulled down under it. */
export function reachOf(gap: number) {
  'worklet';
  return gap * 0.93;
}

/** Where the ball's centre is: at the end of the drop, or, once it has `settled`, in the middle of the gap. */
export function centreOf(gap: number, settled: number) {
  'worklet';
  return mix(reachOf(gap) - BALL, gap / 2, settled);
}
