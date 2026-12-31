/**
 * Where the mark goes for a finger at `at`. Within `reach` of a place worth stopping at it stays behind, close to that
 * place, and has caught up again when it leaves. It never jumps, and never goes backwards.
 */
export function hold(at: number, places: readonly number[], reach: number) {
  'worklet';
  for (const place of places) {
    const away = at - place;
    if (Math.abs(away) < reach) return place + (away * away * away) / (reach * reach);
  }
  return at;
}

/** The finger that `hold` would turn into `shown`, so that a mark can be picked up where it is. */
export function unhold(shown: number, places: readonly number[], reach: number) {
  'worklet';
  for (const place of places) {
    const away = shown - place;
    if (Math.abs(away) < reach) return place + Math.cbrt(away * reach * reach);
  }
  return shown;
}
