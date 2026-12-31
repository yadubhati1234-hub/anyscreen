/** Which items are open after a tap on `item`. */
export function toggled(open: readonly number[], item: number, single: boolean) {
  if (open.includes(item)) return open.filter((one) => one !== item);
  return single ? [item] : [...open, item].sort((a, b) => a - b);
}

/** How much of an answer shows, in whole pixels, so that the page can be scrolled by exactly the same amount. */
export function shownOf(open: number, tall: number, pixels: number) {
  'worklet';
  return Math.round(Math.max(0, open) * tall * pixels) / pixels;
}

/**
 * How far the upright stroke of the plus has lain down, in degrees. 90 makes it a minus. A finger on the question
 * already tips it, in the direction it is about to go.
 */
export function tipOf(open: number, press: number) {
  'worklet';
  return 90 * open + 14 * press * (1 - 2 * open);
}
