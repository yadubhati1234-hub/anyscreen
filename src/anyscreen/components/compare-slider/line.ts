import { clamp, progress } from '../../foundation/math';

/** Points between a label and the line, and the height below which a label can't be read any more. */
const AIR = 14;
const LEGIBLE = 16;

export type LabelBox = { width: number; height: number };

/**
 * A label is never wider than the room between its edge of the picture and the line: it makes itself smaller by exactly
 * what it lacks, and fades once it is too small to read. `room` is counted from the edge of the picture.
 */
export function fitted(room: number, side: number, { width, height }: LabelBox) {
  'worklet';
  if (!width) return { scale: 1, opacity: 0 };
  const scale = clamp((room - side - AIR) / width, 0, 1);
  // A small label that has all its room is as readable as it was meant to be.
  const least = Math.min(LEGIBLE, height * 0.8);
  return { scale: Math.max(scale, 0.01), opacity: progress(scale * height, least * 0.6, least) };
}

/**
 * A note keeps its size and hangs from the left edge of its label, so on the right side it moves along with the line. When it
 * no longer fits between the line and the side of the picture it fades. `line` is counted from the left, `label` is how wide the
 * label is at the moment.
 */
export function hung(line: number, picture: number, side: number, label: number, note: number, right: boolean) {
  'worklet';
  const left = right ? picture - side - Math.max(label, note) : side;
  const clear = right ? left - (line + AIR) : line - AIR - (left + note);
  return { left, opacity: note ? progress(clear, -10, 0) : 0 };
}

/** Pulled past an edge the pictures stretch that way, from the opposite edge. `over` is in points, negative to the left. */
export function stretched(over: number, width: number) {
  'worklet';
  if (!width) return { scale: 1, shift: 0 };
  return { scale: 1 + Math.abs(over) / width, shift: over / 2 };
}

/** The handle gets slim and tall as it hurries. `behind` is how far it has just come, in points. */
export function slim(behind: number) {
  'worklet';
  const hurry = progress(Math.abs(behind), 0, 48);
  return { wide: 1 - 0.58 * hurry, tall: 1 + 0.32 * hurry };
}
