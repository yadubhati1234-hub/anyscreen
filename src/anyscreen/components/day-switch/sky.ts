/** The sky is 220 wide and 100 high, and the sun 80. Everything below is measured on that. */
export const WIDE = 2.2;
export const DISC = 80;
export const EDGE = 10;
export const WAY = 220 - DISC - 2 * EDGE;

/** Clouds as rows of round heads, `x, y, radius`. By day they lie along the bottom, away from the sun. */
export const FAR = [[88, 104, 22], [118, 92, 24], [150, 80, 26], [182, 66, 28], [212, 48, 30]] as const;
export const NEAR = [[64, 112, 20], [96, 112, 24], [130, 104, 26], [162, 96, 26], [192, 84, 28], [218, 70, 28]] as const;

/** Stars, `x, y, size`. They stand where the clouds were gone from and the moon isn't. */
export const STARS = [[30, 30, 9], [52, 62, 5], [70, 24, 5], [88, 46, 11], [44, 82, 4], [104, 74, 5], [112, 22, 4], [22, 58, 4]] as const;

/** Craters on the moon, from the middle of it, as parts of its radius. */
export const CRATERS = [[-0.34, 0.12, 0.3], [0.3, -0.4, 0.2], [0.34, 0.36, 0.24], [-0.12, -0.5, 0.12]] as const;

/** Where to go when it is let go: on with a flick, otherwise to the nearer side. */
export function landing(at: number, speed: number) {
  'worklet';
  if (Math.abs(speed) > 1.6) return speed > 0 ? 1 : 0;
  return at > 0.5 ? 1 : 0;
}

/** How far the sun hangs below its line, for a day that has come `t` of the way: it dips once in the middle. */
export function dipAt(t: number) {
  'worklet';
  const p = Math.min(1, Math.max(0, t));
  return 4 * p * (1 - p);
}

/** A star with four points, its middle at 0 and its points at 1. */
export const STAR = 'M0 -1C0.12 -0.26 0.26 -0.12 1 0C0.26 0.12 0.12 0.26 0 1C-0.12 0.26 -0.26 0.12 -1 0C-0.26 -0.12 -0.12 -0.26 0 -1Z';
