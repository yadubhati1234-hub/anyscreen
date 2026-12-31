/** How near a stop it is drawn in, in stops. */
const PULL = 0.3;

/** Where the block goes for a finger at `at`, both counted in stops. Close to a stop it stays behind, nearer to the stop. */
export function drawnIn(at: number) {
  'worklet';
  const stop = Math.round(at);
  const away = at - stop;
  return Math.abs(away) < PULL ? stop + (away * away * away) / (PULL * PULL) : at;
}

/** The finger that `drawnIn` would turn into `shown`, so that the block can be caught where it is. */
export function letOut(shown: number) {
  'worklet';
  const stop = Math.round(shown);
  const away = shown - stop;
  return Math.abs(away) < PULL ? stop + Math.cbrt(away * PULL * PULL) : shown;
}

/** The middle of every stop in points, so that the space between two words is the same however long they are. */
export function spread(rooms: readonly number[], width: number) {
  const gap = (width - rooms.reduce((sum, room) => sum + room, 0)) / Math.max(1, rooms.length - 1);
  let left = 0;
  return rooms.map((room) => {
    const middle = Math.round(left + room / 2);
    left += room + gap;
    return middle;
  });
}

/** From stops to points. Past the first and the last it goes on at the same rate. */
export function pointAt(at: number, middles: readonly number[]) {
  'worklet';
  if (middles.length < 2) return middles[0] ?? 0;
  const before = Math.min(middles.length - 2, Math.max(0, Math.floor(at)));
  return middles[before] + (middles[before + 1] - middles[before]) * (at - before);
}

/** And back. */
export function stopAt(point: number, middles: readonly number[]) {
  'worklet';
  if (middles.length < 2) return 0;
  let before = 0;
  while (before < middles.length - 2 && point > middles[before + 1]) before++;
  return before + (point - middles[before]) / (middles[before + 1] - middles[before]);
}

/** The word a tap is meant for: halfway through the space between two words it goes over to the next. */
export function wordAt(point: number, middles: readonly number[], rooms: readonly number[]) {
  'worklet';
  let i = 0;
  while (i < middles.length - 1 && point * 2 > middles[i] + rooms[i] / 2 + middles[i + 1] - rooms[i + 1] / 2) i++;
  return i;
}

/** From 0 to 1 without a corner at either end. */
function smooth(t: number) {
  'worklet';
  return t * t * (3 - 2 * t);
}

/**
 * How far a word steps aside for the block. `away` is how far the word is from the middle of the block, `half` is half the
 * block's width, `next` how far it is to the stop the block comes from, and `most` the furthest it may go. The word gives way
 * as the block comes, is furthest out when the edge is there, and goes back to its place under the block. At rest every word
 * is in its place.
 */
export function aside(away: number, half: number, next: number, most: number) {
  'worklet';
  const far = Math.abs(away);
  const room = Math.max(1, Math.min(44, next - half));
  if (far >= half + room) return 0;
  return Math.sign(away) * Math.min(most, room * 0.55) * (far < half ? smooth(far / half) : 1 - smooth((far - half) / room));
}
