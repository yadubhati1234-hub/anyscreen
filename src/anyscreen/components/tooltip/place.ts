export type Rect = { x: number; y: number; width: number; height: number };
export type Side = 'top' | 'bottom';

/** Between the thing and the point of the arrow. */
const GAP = 6;
export const ARROW = 8;

/** Where a bubble of this size stands beside `target`, on which side, and where its arrow is, from its own left edge. */
export function placeOf(target: Rect, bubble: { width: number; height: number }, screen: Rect, wish: Side, margin = 12) {
  const need = bubble.height + ARROW + GAP;
  const above = target.y - screen.y - margin;
  const below = screen.y + screen.height - margin - target.y - target.height;
  const side: Side = wish === 'top' ? (above >= need || above >= below ? 'top' : 'bottom') : below >= need || below >= above ? 'bottom' : 'top';
  const middle = target.x + target.width / 2;
  const x = Math.min(screen.x + screen.width - margin - bubble.width, Math.max(screen.x + margin, middle - bubble.width / 2));
  const y = side === 'top' ? target.y - GAP - ARROW - bubble.height : target.y + target.height + GAP + ARROW;
  // The arrow never leaves the straight part between two round corners.
  const arrow = Math.min(bubble.width - 22, Math.max(22, middle - x));
  return { side, x, y, arrow };
}

/** Milliseconds a hint stays: long enough to read it slowly. */
export const timeToRead = (text: string) => Math.min(9000, 1400 + text.trim().split(/\s+/).length * 320);
