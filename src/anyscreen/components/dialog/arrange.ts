export type ActionKind = 'main' | 'quiet' | 'danger';

/** Whether these actions fit next to each other, for a type size of 17 points times `scale`. */
export function sideBySide(labels: string[], room: number, scale = 1) {
  if (labels.length !== 2) return false;
  // Half the row, without the padding in the button. A letter is taken as wide as an "n" in semibold: when in doubt
  // they stack, because a label on two lines is worse than a button more.
  const half = (room - GAP) / 2 - 2 * PADDING;
  return labels.every((label) => label.length * 9.4 * Math.min(scale, 1.4) <= half);
}

/** The order they are drawn in: the main one under the thumb, last in a row and first in a stack. */
export function inOrder<T extends { kind?: ActionKind }>(actions: T[], row: boolean) {
  const main = actions.filter((a) => a.kind === 'main');
  const rest = actions.filter((a) => a.kind !== 'main');
  return row ? [...rest, ...main] : [...main, ...rest];
}

export const GAP = 8;
const PADDING = 12;
