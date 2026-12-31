/** The outline of a badge while it's pulled: what stays at home, the ball in the hand, and the neck between them. */

/** Height of a badge with figures, and of a dot. */
export const TALL = 20;
export const DOT = 10;
/** How far the ball gets before the neck breaks, in radii of the ball. */
const STRETCH = 7.2;
/** Half the thickness of the neck when it lets go. */
const THREAD = 0.55;
/** What is left at home when the neck breaks, as a share of what was there. */
const LEFT = 0.36;

export const breakAt = (ball: number) => {
  'worklet';
  return Math.min(80, 20 + ball * (STRETCH - 2));
};

/** The ball that holds as much as a pill of this size. */
export function ballOf(width: number, height: number) {
  'worklet';
  const r = height / 2;
  return Math.sqrt((Math.PI * r * r + (width - height) * height) / Math.PI);
}

/** Radius of what is left at home with the ball `apart` from it. It empties into the ball. */
export function homeOf(ball: number, apart: number) {
  'worklet';
  const t = Math.min(1, apart / breakAt(ball));
  return ball * (1 - (1 - LEFT) * Math.sqrt(t));
}

type Neck = { bend: number; along: number; out: number };

/** Curves that touch both balls from outside. `along` and `out` place their centres, counted from home. */
function curve(home: number, ball: number, apart: number, bend: number): Neck {
  'worklet';
  const along = ((home + bend) ** 2 - (ball + bend) ** 2 + apart * apart) / (2 * apart);
  return { bend, along, out: Math.sqrt(Math.max(0, (home + bend) ** 2 - along * along)) };
}

/** The bend that makes a neck just `half` thick at its thinnest. */
function bendFor(home: number, ball: number, apart: number, half: number) {
  'worklet';
  const a = home - half;
  const b = ball - half;
  const q = (b - a) / a;
  const c = b * (b - a) - apart * apart;
  const along = -c / (apart + Math.sqrt(Math.max(0, apart * apart - q * c)));
  return ((along * along) / a - home - half) / 2;
}

/**
 * The neck at any distance up to the break. Its sides begin as straight lines and bend more the further it's pulled, so
 * that it is a thread exactly where it lets go. Nothing is returned while one ball is still inside the other.
 */
export function neckOf(home: number, ball: number, apart: number): Neck | null {
  'worklet';
  if (apart <= Math.abs(ball - home) + 0.05) return null;
  const far = breakAt(ball);
  const last = bendFor(homeOf(ball, far), ball, far, THREAD);
  return curve(home, ball, apart, Math.min(4000, last * (far / Math.min(apart, far)) ** 1.7));
}

export function waistOf({ out, bend }: Neck) {
  'worklet';
  return out - bend;
}

export type Point = { x: number; y: number };

/** Turns "this far along the line, this far to its side" into a place on the screen. */
function placer(from: Point, to: Point, apart: number) {
  'worklet';
  const dx = (to.x - from.x) / apart;
  const dy = (to.y - from.y) / apart;
  return (along: number, side: number) => {
    'worklet';
    return `${(from.x + dx * along - dy * side).toFixed(2)} ${(from.y + dy * along + dx * side).toFixed(2)}`;
  };
}

/** A pill round `x, y`. A circle when it is as wide as it's tall. */
export function pillPath({ x, y }: Point, width: number, height: number) {
  'worklet';
  if (height < 0.1) return '';
  const r = Math.min(width, height) / 2;
  const flat = Math.max(0.01, width - 2 * r);
  return `M${x - flat / 2} ${y - r}h${flat}a${r} ${r} 0 0 1 0 ${2 * r}h${-flat}a${r} ${r} 0 0 1 0 ${-2 * r}Z`;
}

/** The neck between two balls, drawn from the middle of one to the middle of the other. */
export function neckPath(from: Point, home: number, to: Point, ball: number) {
  'worklet';
  const apart = Math.hypot(to.x - from.x, to.y - from.y);
  const neck = neckOf(home, ball, apart);
  if (!neck) return '';
  const { bend, along, out } = neck;
  const at = placer(from, to, apart);
  const h = home / (home + bend);
  const b = ball / (ball + bend);
  const far = apart + (along - apart) * b;
  return (
    `M${at(0, 0)}L${at(along * h, -out * h)}A${bend} ${bend} 0 0 0 ${at(far, -out * b)}L${at(apart, 0)}` +
    `L${at(far, out * b)}A${bend} ${bend} 0 0 0 ${at(along * h, out * h)}Z`
  );
}

/** What the broken neck leaves on a ball: a point, `reach` from its middle, that is drawn in until `reach` is the radius. */
export function tailPath(from: Point, towards: Point, ball: number, reach: number) {
  'worklet';
  if (reach <= ball + 0.05 || ball < 0.1) return '';
  const at = placer(from, towards, Math.hypot(towards.x - from.x, towards.y - from.y) || 1);
  const bend = (reach * reach - ball * ball) / (2 * ball);
  const t = ball / (ball + bend);
  return (
    `M${at(0, 0)}L${at(reach * t, -bend * t)}A${bend} ${bend} 0 0 0 ${at(reach, 0)}` +
    `A${bend} ${bend} 0 0 0 ${at(reach * t, bend * t)}Z`
  );
}

/** Which way each drop of a burst flies, in turns, how far, and its share of the radius. Their areas add up to the ball. */
export const SPRAY = [
  [0.02, 1.25, 0.3],
  [0.11, 0.55, 0.42],
  [0.27, 0.95, 0.44],
  [0.38, 1.4, 0.24],
  [0.5, 0.7, 0.46],
  [0.63, 1.2, 0.34],
  [0.76, 0.5, 0.36],
  [0.86, 1.05, 0.42],
] as const;

/** The burst at `t`, 0 to 1. It goes on the way it was thrown, and the drops dry up as they fall. */
export function burstPath({ x, y }: Point, ball: number, t: number, drift: Point) {
  'worklet';
  if (t >= 1) return '';
  const out = 1 - (1 - t) ** 3;
  const core = ball * Math.max(0, 1 - t * 5);
  let d = pillPath({ x: x + drift.x * out, y: y + drift.y * out }, core * 2, core * 2);
  for (const [turn, far, share] of SPRAY) {
    const angle = turn * 2 * Math.PI;
    const reach = ball * (0.5 + 2.5 * far * out);
    const r = ball * share * (1 - t * t);
    const at = { x: x + drift.x * out + Math.cos(angle) * reach, y: y + drift.y * out + Math.sin(angle) * reach + 12 * t * t };
    d += pillPath(at, r * 2, r * 2);
  }
  return d;
}

/** What the badge says, and how wide it has to be for it. */
export function faceOf(count: number, max: number) {
  const text = count > max ? `${max}+` : String(count);
  return { text, width: Math.max(TALL, Math.round(text.length * 7.6 + 11)) };
}
