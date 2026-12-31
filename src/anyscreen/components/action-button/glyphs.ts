/** The points of one line, x and y in turn, on a 24 by 24 grid. Every line has the same number of them. */
export type Line = readonly number[];
export type Shape = { lines: readonly Line[]; solid: boolean };

type Point = readonly [number, number];

/** Enough for a circle to look round at 100 points across. */
export const POINTS = 32;

/** Fills up a line with points on its longest stretches. Its corners stay corners. */
export function spread(corners: readonly Point[], count = POINTS): number[] {
  const lengths = corners.slice(1).map(([x, y], i) => Math.hypot(x - corners[i][0], y - corners[i][1]));
  const parts = lengths.map(() => 1);
  for (let left = count - corners.length; left > 0; left--) {
    let longest = 0;
    lengths.forEach((length, i) => {
      if (length / parts[i] > lengths[longest] / parts[longest]) longest = i;
    });
    parts[longest]++;
  }
  const out: number[] = [];
  parts.forEach((n, i) => {
    const [[ax, ay], [bx, by]] = [corners[i], corners[i + 1]];
    for (let k = 0; k < n; k++) out.push(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
  });
  out.push(...corners[corners.length - 1]);
  return out;
}

const line = (...xy: number[]): Point[] => xy.flatMap((x, i) => (i % 2 ? [] : [[x, xy[i + 1]] as const]));
/** Closed, and begun halfway along its first side, so that no corner is left open. */
const ring = (...xy: number[]): Point[] => {
  const all = line(...xy);
  const middle: Point = [(all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2];
  return [middle, ...all.slice(1), all[0], middle];
};
/** Part of a circle. Degrees run clockwise from the right. */
const arc = (x: number, y: number, r: number, from: number, to: number, n = 20): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
  });
const circle = (x: number, y: number, r: number) => arc(x, y, r, -90, 270, POINTS - 1);

const HEART: Point[] = [[12, 20.5], [4, 12.3], ...arc(7.5, 9, 4.8, 140, 316, 11), [12, 6.7], ...arc(16.5, 9, 4.8, 224, 400, 11), [20, 12.3], [12, 20.5]];
const BOOKMARK = ring(6, 3.5, 18, 3.5, 18, 20.5, 12, 15.5, 6, 20.5);
const HORN = ring(3, 9, 7, 9, 12, 4.8, 12, 19.2, 7, 15, 3, 15);
const BODY = ring(5, 10.5, 19, 10.5, 19, 21, 5, 21);
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  return line(12 + 7.4 * Math.cos(a), 12 + 7.4 * Math.sin(a), 12 + 10.6 * Math.cos(a), 12 + 10.6 * Math.sin(a));
});
const BELL: Point[] = [[5, 17.5], [5, 11], ...arc(12, 11, 7, 180, 360, 16), [19, 17.5]];

const drawn = (...lines: Point[][]): Shape => ({ lines: lines.map((l) => spread(l)), solid: false });
const solid = (...lines: Point[][]): Shape => ({ ...drawn(...lines), solid: true });

export const glyphs = {
  menu: drawn(line(3.5, 6, 20.5, 6), line(3.5, 12, 20.5, 12), line(3.5, 18, 20.5, 18)),
  close: drawn(line(5.5, 5.5, 18.5, 18.5), line(5.5, 18.5, 18.5, 5.5)),
  plus: drawn(line(12, 4, 12, 20), line(4, 12, 20, 12)),
  minus: drawn(line(4, 12, 20, 12)),
  check: drawn(line(4, 12.5, 9.5, 18, 20, 6.5)),
  'arrow-left': drawn(line(11.5, 4.5, 4, 12, 11.5, 19.5), line(21, 12, 4.5, 12)),
  'arrow-right': drawn(line(12.5, 4.5, 20, 12, 12.5, 19.5), line(3, 12, 19.5, 12)),
  'arrow-up': drawn(line(4.5, 11.5, 12, 4, 19.5, 11.5), line(12, 21, 12, 4.5)),
  'arrow-down': drawn(line(4.5, 12.5, 12, 20, 19.5, 12.5), line(12, 3, 12, 19.5)),
  'chevron-up': drawn(line(4.5, 15.5, 12, 8, 19.5, 15.5)),
  'chevron-down': drawn(line(4.5, 8.5, 12, 16, 19.5, 8.5)),
  'chevron-left': drawn(line(15.5, 4.5, 8, 12, 15.5, 19.5)),
  'chevron-right': drawn(line(8.5, 4.5, 16, 12, 8.5, 19.5)),
  // Cut in two down the middle, so that each half becomes one bar of the pause sign.
  play: solid(ring(7, 4.6, 13, 8.3, 13, 15.7, 7, 19.4), ring(13, 8.3, 19, 12, 19, 12, 13, 15.7)),
  pause: solid(ring(6.5, 5, 9, 5, 9, 19, 6.5, 19), ring(15, 5, 17.5, 5, 17.5, 19, 15, 19)),
  stop: solid(ring(6, 6, 18, 6, 18, 18, 6, 18)),
  mic: drawn([...arc(12, 6.5, 3.5, 180, 360, 10), ...arc(12, 11, 3.5, 0, 180, 10), [8.5, 6]], arc(12, 11, 7, 180, 0, 20), line(12, 18, 12, 21.5)),
  search: drawn(circle(10.5, 10.5, 6.5), line(15.2, 15.2, 21, 21)),
  heart: drawn(HEART),
  'heart-solid': solid(HEART),
  bookmark: drawn(BOOKMARK),
  'bookmark-solid': solid(BOOKMARK),
  lock: drawn(BODY, [[8, 10.5], [8, 7.5], ...arc(12, 7.5, 4, 180, 360, 12), [16, 10.5]]),
  unlock: drawn(BODY, [[8, 10.5], [8, 6], ...arc(12, 6, 4, 180, 360, 12), [16, 6.6]]),
  bell: drawn(BELL, line(3, 17.5, 21, 17.5), line(9.5, 21, 14.5, 21)),
  'bell-off': drawn(BELL, line(3, 17.5, 21, 17.5), line(3.5, 3.5, 20.5, 20.5)),
  sun: drawn(circle(12, 12, 4.4), ...RAYS),
  moon: drawn([...arc(12.58, 11.42, 8.5, -111.2, -338.8, 20), ...arc(17.42, 6.58, 8.5, 68.8, 201.2, 10).slice(1)]),
  volume: drawn(HORN, arc(12, 12, 4.8, -48, 48, 10), arc(12, 12, 8.8, -48, 48, 14)),
  mute: drawn(HORN, line(15.5, 9, 21.5, 15), line(15.5, 15, 21.5, 9)),
  download: drawn(line(7, 10.5, 12, 15.5, 17, 10.5), line(12, 3, 12, 15), line(4, 20.5, 20, 20.5)),
  upload: drawn(line(7, 8, 12, 3, 17, 8), line(12, 15.5, 12, 3.5), line(4, 20.5, 20, 20.5)),
  copy: drawn(ring(8.5, 8.5, 20.5, 8.5, 20.5, 20.5, 8.5, 20.5), line(5, 15.5, 3.5, 15.5, 3.5, 3.5, 15.5, 3.5, 15.5, 5)),
  more: solid(circle(5, 12, 1), circle(12, 12, 1), circle(19, 12, 1)),
} as const satisfies Record<string, Shape>;

export type GlyphName = keyof typeof glyphs;

const apart = (a: Line, b: Line) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);
const turned = (l: Line) => l.flatMap((_, i) => (i % 2 ? [] : [l[l.length - 2 - i], l[l.length - 1 - i]]));

/**
 * Finds a partner in `to` for every line that is drawn now, the nearest pair first, and drawn backwards if that is shorter.
 * Lines without one join a line that has: they lie on top of each other, and nobody can tell.
 */
export function pairUp(from: readonly Line[], to: readonly Line[]): { from: number[]; to: number[] } {
  const pairs = from.flatMap((a, i) =>
    to.map((b, j) => {
      const back = turned(b);
      const [ahead, behind] = [apart(a, b), apart(a, back)];
      return { i, j, far: Math.min(ahead, behind), b: ahead <= behind ? b : back };
    }),
  );
  pairs.sort((a, b) => a.far - b.far);
  const [usedFrom, usedTo] = [new Set<number>(), new Set<number>()];
  const out = { from: [] as number[], to: [] as number[] };
  const join = ({ i, j, b }: (typeof pairs)[number]) => {
    usedFrom.add(i);
    usedTo.add(j);
    out.from.push(...from[i]);
    out.to.push(...b);
  };
  for (const pair of pairs) if (!usedFrom.has(pair.i) && !usedTo.has(pair.j)) join(pair);
  for (const pair of pairs) if (!usedFrom.has(pair.i) || !usedTo.has(pair.j)) join(pair);
  return out;
}

/** The lines back out of one long list. */
export const linesOf = (all: readonly number[]): number[][] =>
  Array.from({ length: all.length / (POINTS * 2) }, (_, i) => all.slice(i * POINTS * 2, (i + 1) * POINTS * 2));

/** `t` of the way from one drawing to the other, as the `d` of a path. */
export function pathAt(from: readonly number[], to: readonly number[], t: number) {
  'worklet';
  const each = POINTS * 2;
  let d = '';
  for (let i = 0; i < to.length; i += 2) {
    const x = from[i] + (to[i] - from[i]) * t;
    const y = from[i + 1] + (to[i + 1] - from[i + 1]) * t;
    d += `${i % each ? 'L' : 'M'}${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  }
  return d;
}
