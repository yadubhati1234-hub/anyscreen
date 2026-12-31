/** One action, and the round bed of its icon. */
export const ROW = 54;
export const BED = 42;
/** Round the rows. The bed, the row and the card have the same middle, so their corners nest. */
export const PAD = 5;
export const CORNER = PAD + ROW / 2;
/** Between the button and the card. */
export const GAP = 10;

/** How far a thumb can slip off the card before it lets go of its row. */
const SLACK = 28;

/** The height of a card with `count` actions. */
export const heightOf = (count: number) => count * ROW + 2 * PAD;

/** How far the middle of a row lies above the middle of the button. The first row is the lowest. */
export function rowUp(i: number, size: number) {
  'worklet';
  return size / 2 + GAP + PAD + ROW * (i + 0.5);
}

/**
 * The row under a finger, or -1. `x` runs from the middle of the button away from the edge of the screen, and `y` upwards.
 * It starts at the rim of the button, so that a thumb on its way up is never over nothing.
 */
export function rowAt(x: number, y: number, count: number, width: number, size: number) {
  'worklet';
  const up = y - size / 2 - GAP - PAD;
  if (y < size / 2 || up > count * ROW + SLACK) return -1;
  if (x < -CORNER - SLACK || x > width - CORNER + SLACK) return -1;
  return Math.min(count - 1, Math.max(0, Math.floor(up / ROW)));
}

/** The card on its way out of the button: its sides from the middle of the button, and its corner. */
export function shapeAt(open: number, width: number, height: number, size: number) {
  'worklet';
  const mix = (from: number, to: number) => from + (to - from) * open;
  return {
    /** Towards the edge of the screen. */
    outer: mix(size / 2, CORNER),
    /** Upwards, so below the middle it is negative. */
    foot: mix(-size / 2, size / 2 + GAP),
    width: Math.max(size * 0.8, mix(size, width)),
    height: Math.max(size * 0.8, mix(size, height)),
    corner: mix(size / 2, CORNER),
  };
}
