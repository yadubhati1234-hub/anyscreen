/** Where a row is, from the top of the list, and whether it can be pressed. */
export type Spot = { id: string; top: number; bottom: number; live: boolean };

/** The row under a finger, if it can be pressed. */
export function spotAt(spots: readonly Spot[], y: number) {
  'worklet';
  for (const spot of spots) if (spot.live && y >= spot.top && y < spot.bottom) return spot;
  return null;
}

/** 0 to 1, how much of a hairline at `y` shows beside a highlight from `top` to `bottom`. It is gone where they touch. */
export function clear(y: number, top: number, bottom: number) {
  'worklet';
  const outside = Math.max(top - y, y - bottom);
  return Math.min(1, Math.max(0, (outside - 1) / 6));
}

/**
 * The rows to draw, by key: all of `next`, and those of `shown` that have been taken out and still have to close. They
 * stay behind the row they were behind.
 */
export function staying(shown: readonly string[], next: readonly string[]) {
  const list = [...next];
  shown.forEach((key, i) => {
    if (next.includes(key)) return;
    list.splice(i === 0 ? 0 : list.indexOf(shown[i - 1]) + 1, 0, key);
  });
  return list;
}
