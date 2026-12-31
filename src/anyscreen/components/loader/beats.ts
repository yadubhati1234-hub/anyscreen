/** How high a ball is, and how flat it is pressed as it lands. It hops in the first half of its round and rests in the second. */
export function bump(t: number): [number, number] {
  'worklet';
  const k = ((t % 1) + 1) % 1;
  if (k < 0.46) {
    const x = k / 0.46;
    return [4 * x * (1 - x), 0];
  }
  if (k < 0.62) return [0, Math.sin(((k - 0.46) / 0.16) * Math.PI)];
  return [0, 0];
}

const smooth = (x: number) => {
  'worklet';
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** The path of the arc at `t`. It ends each round where the next one begins. */
export function arc(t: number, c: number, r: number) {
  'worklet';
  const least = 0.06;
  const [tail, head] = [smooth(t * 2 - 1), smooth(t * 2)];
  // In a round both ends go three quarters further, and the whole turns by the last quarter.
  const from = (tail * 0.75 + t * 1.25) * 2 * Math.PI;
  const to = (head * 0.75 + t * 1.25 + least) * 2 * Math.PI;
  const large = to - from > Math.PI ? 1 : 0;
  return `M${c + r * Math.sin(from)} ${c - r * Math.cos(from)}A${r} ${r} 0 ${large} 1 ${c + r * Math.sin(to)} ${c - r * Math.cos(to)}`;
}

/** The four places, clockwise. */
const PLACES = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
/** Twelve moves, and every tile has gone once around. */
export const WALK = 12;

/** Where tile `i` is. The gap goes round against the clock, so the tiles go round with it. */
export function walk(t: number, i: number) {
  'worklet';
  const move = t * WALK;
  // Tiles begin on places 0, 1, 2. The one before the gap moves first, then the one before that.
  const order = 2 - i;
  const done = Math.floor((move - order) / 3) + 1;
  const part = smooth(((move - order) / 3 - Math.floor((move - order) / 3)) * 3);
  const steps = done - 1 + part;
  const at = i + Math.max(0, steps);
  const a = PLACES[((Math.floor(at) % 4) + 4) % 4];
  const b = PLACES[((Math.ceil(at) % 4) + 4) % 4];
  const k = at - Math.floor(at);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
