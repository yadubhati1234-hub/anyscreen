import { clamp, project } from '../../foundation/math';

/** The side that would act: -1 is `right`, uncovered by moving left; 1 is `left`; 0 is neither. */
export type Verdict = -1 | 0 | 1;

/** How far a row has to be pulled before letting go acts: a comfortable reach for a thumb, also on a tablet. */
export function decidingPoint(width: number) {
  'worklet';
  return clamp(width * 0.37, 96, 180);
}

/** Going back takes this much more than getting there, so an unsteady finger at the point doesn't flicker. */
const SLACK = 16;

/**
 * What letting go now would do. The icon and the release both ask this, so the icon is always right.
 * It counts where the row is heading, not only where it is: a flick acts early, and a row that is
 * already on its way home doesn't act.
 */
export function verdict(x: number, velocity: number, point: number, before: Verdict): Verdict {
  'worklet';
  const side = Math.sign(x) as Verdict;
  // 0.99 carries a tenth of a second: a drag at reading speed decides by place, a flick by speed.
  const heading = (x + project(velocity, 0.99)) * side;
  return heading > (before === side ? point - SLACK : point) ? side : 0;
}
