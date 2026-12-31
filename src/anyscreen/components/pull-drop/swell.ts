import { clamp, mix } from '../../foundation/math';

/** Everything that shapes the surface at one moment. Heights go up, in points from still water. */
export type Surface = {
  /** How far the swell has travelled, in radians. */
  travel: number;
  /** Half the height of a wave, and the length of one. */
  tall: number;
  long: number;
  /** The water pulled up by the finger, and where. */
  lift: number;
  at: number;
  /** Seconds since something fell in at `at`. */
  ring: number;
};

/** A sea on the scale of a phone. Longer periods make longer waves, higher ones are steeper. */
export function swellOf(metres: number, seconds: number) {
  return { tall: clamp(3 + metres * 7.5, 2, 26), long: clamp(70 + seconds * 19, 120, 340) };
}

/**
 * A swell. Its crests are narrower than its troughs, as in real water, which is what the second term does. The third is
 * a smaller sea that runs through the first, so that no two waves are the same.
 */
export function wave(x: number, travel: number, tall: number, long: number) {
  'worklet';
  const a = (2 * Math.PI * x) / long - travel;
  const steep = Math.min(0.24, (1.9 * tall) / long);
  return tall * (Math.cos(a) + steep * Math.cos(2 * a) + 0.2 * Math.cos(a * 1.73 - travel * 0.4 + 1));
}

/** How far the rings have run, per second, and how long one is. */
const RUN = 210;
const RIPPLE = 30;

/** The hole a drop leaves, which closes and stands up again, and a few rings that run away from it both ways. */
export function rings(away: number, age: number) {
  'worklet';
  if (age > 2.6) return 0;
  // Rounded off in the middle, or the two sides would meet in a point.
  const front = Math.sqrt(away * away + 144) - 12 - age * RUN;
  const hole = -17 * Math.exp(-((away / 19) ** 2)) * Math.exp(-age / 0.16) * Math.cos(age * 17);
  const run = 7.5 * Math.min(1, age * 9) * Math.exp(-age / 0.75) * Math.exp(-((front / 40) ** 2)) * Math.cos((2 * Math.PI * front) / RIPPLE);
  return hole + run;
}

/** The height of the swell at `x`, without the rings. */
function swellAt(x: number, s: Surface) {
  'worklet';
  const own = wave(x, s.travel, s.tall, s.long);
  const away = x - s.at;
  if (s.lift < 0.01) return own;
  // Where it is being pulled the surface is drawn tight, and the waves can't bend it. The drop stands on that flat place.
  const tight = Math.exp(-((away / 72) ** 4)) * clamp(s.lift / 8, 0, 1);
  const here = wave(s.at, s.travel, s.tall, s.long);
  const slope = (wave(s.at + 8, s.travel, s.tall, s.long) - wave(s.at - 8, s.travel, s.tall, s.long)) / 16;
  return mix(own, here + slope * away, tight) + s.lift * Math.exp(-((away / 84) ** 4));
}

/** The height of the surface at `x`. */
export function heightAt(x: number, s: Surface) {
  'worklet';
  return swellAt(x, s) + rings(x - s.at, s.ring);
}

/** The slope at `x`, as the turn in degrees of something `wide` that floats there. */
export function leanAt(x: number, wide: number, s: Surface) {
  'worklet';
  return (-Math.atan2(heightAt(x + wide / 2, s) - heightAt(x - wide / 2, s), wide) * 180) / Math.PI;
}

/** Close enough together that a ring is still round. */
const STEP = 5;

/** The surface as a line across `width`, `depth` points down, where the movement of the waves has partly died away. */
export function linePath(width: number, still: number, depth: number, s: Surface) {
  'worklet';
  // In deep water the movement halves about every tenth of a wavelength, so rings are gone where the swell still goes on.
  const swell = Math.exp((-6.3 * depth) / s.long);
  const ring = Math.exp((-6.3 * depth) / RIPPLE);
  const at = (x: number) => {
    'worklet';
    return still + depth - swellAt(x, s) * swell - rings(x - s.at, s.ring) * ring;
  };
  // Curves through the points half way between, so that no corner shows.
  let [x, y] = [-STEP, at(-STEP)];
  let d = `M${x} ${y.toFixed(2)}`;
  while (x <= width + STEP) {
    const next = at(x + STEP);
    d += `Q${x} ${y.toFixed(2)} ${x + STEP / 2} ${((y + next) / 2).toFixed(2)}`;
    [x, y] = [x + STEP, next];
  }
  return d;
}

/** The same line, filled down to `floor`. */
export function bodyPath(width: number, still: number, floor: number, s: Surface) {
  'worklet';
  return `${linePath(width, still, 0, s)}L${width + STEP * 2} ${floor}H${-STEP}Z`;
}

/** How far the finger has raised the swell for a list pulled down by `gap`. It gives less and less. */
export function liftOf(gap: number) {
  'worklet';
  return 38 * (1 - Math.exp(-Math.max(0, gap) / 80));
}

/** The part of the water that is drawn anew in every frame reaches this far above and below the still surface. */
export const UP = 96;
export const DOWN = 64;

/** A swell further off: higher up in the picture, smaller, shorter, and out of step with the one in front. */
export function distant(width: number, up: number, tall: number, long: number, step: number, s: Surface) {
  'worklet';
  let d = '';
  for (let x = -10; x <= width + 10; x += 10) {
    const y = UP - up - wave(x, s.travel * long + step, s.tall * tall, s.long * long);
    d += `${d ? 'L' : 'M'}${x} ${y.toFixed(2)}`;
  }
  return `${d}L${width + 10} ${UP + DOWN}H-10Z`;
}
