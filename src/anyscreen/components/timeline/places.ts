export type TimelineItem = {
  id: string;
  /** When it begins, in minutes since midnight. */
  from: number;
  /** When it ends. Without it, it is a moment. */
  to?: number;
  title: string;
  note?: string;
  /** Getting from one place to the next: a row of dots instead of a bar. */
  kind?: 'way';
};

/** Part of a bar between two of the times. Where things overlap they share the width, so a bar can have several. */
export type Piece = {
  item: number;
  way: boolean;
  /** From the left edge of the bars, and how wide, as shares of their width. */
  left: number;
  width: number;
  /** The first and the last time it touches, as places in `at`. */
  a: number;
  b: number;
  /** Which corners are on the outside of the bar: top left, top right, bottom right, bottom left. */
  round: [boolean, boolean, boolean, boolean];
  /** What to add to its upper and lower edge, in points: a cut between two bars, and one point over the seam inside a bar. */
  trim: [top: number, bottom: number];
};

/** The words of one item. */
export type Row = {
  item: number;
  /** The time it stands at, as a place in `at`, and how far below that because others begin at the same time. */
  a: number;
  under: number;
  /** Where its bar ends or the next words begin, whichever comes first. When it opens, the line grows between the two. */
  b: number;
  /** Down to the next words. */
  room: number;
};

/** All that is needed to draw a day, from the top down. */
export type Places = {
  items: TimelineItem[];
  /** Every time at which something begins or ends, and how far down it is. */
  at: number[];
  y: number[];
  rows: Row[];
  pieces: Piece[];
  /** Where nothing happens, from one place in `at` to another. */
  gaps: { a: number; b: number; minutes: number }[];
  /** The times that are printed, as places in `at`. */
  printed: number[];
};

type Room = {
  /** Points for one hour. */
  perHour: number;
  /** The least distance from one title to the next. */
  min: number;
  /** The whole day takes at least this much: an hour gets longer until it does. */
  tall?: number;
};

/** Between two bars that touch. */
export const CUT = 3;
/** Printed times closer than this to another one are left out. */
const APART = 22;

const endOf = (item: TimelineItem) => Math.max(item.from, item.to ?? item.from);

/** True to scale: an hour is an hour long everywhere. Only where two titles would run into each other is it stretched, and just enough. */
export function placesOf(items: readonly TimelineItem[], { perHour, min, tall = 0 }: Room): Places {
  const sorted = [...items].sort((one, two) => one.from - two.from || endOf(two) - endOf(one));
  const at = [...new Set(sorted.flatMap((item) => [item.from, endOf(item)]))].sort((one, two) => one - two);
  const starts = [...new Set(sorted.map((item) => item.from))];

  const heights = (hour: number) => {
    const y = [0];
    for (let i = 1; i < at.length; i++) {
      const from = starts.findLast((time) => time <= at[i - 1])!;
      const next = starts.find((time) => time > from) ?? at[at.length - 1];
      const count = sorted.filter((item) => item.from === from).length;
      const long = ((next - from) / 60) * hour;
      y.push(y[i - 1] + ((at[i] - at[i - 1]) / 60) * hour * Math.max(1, (count * min) / long));
    }
    return y;
  };
  // Halved until it fits: how tall a day gets isn't in proportion to its hours, because of the stretched ones.
  let hour = perHour;
  const total = (y: number[]) => y[y.length - 1] ?? 0;
  if (tall > total(heights(hour))) {
    let [low, high] = [hour, hour * 2 + tall];
    for (let i = 0; i < 40; i++) {
      hour = (low + high) / 2;
      if (total(heights(hour)) < tall) low = hour;
      else high = hour;
    }
  }
  const y = heights(hour).map(Math.round);
  const place = (time: number) => at.indexOf(time);

  const pieces: Piece[] = [];
  const last = new Map<number, Piece>();
  for (let i = 0; i < at.length - 1; i++) {
    const busy = sorted.map((item, k) => ({ item, k })).filter(({ item }) => item.from <= at[i] && endOf(item) >= at[i + 1]);
    busy.forEach(({ item, k }, lane) => {
      const [left, width] = [lane / busy.length, 1 / busy.length];
      const before = last.get(k);
      if (before && before.left === left && before.width === width) before.b = i + 1;
      else {
        const piece: Piece = { item: k, way: item.kind === 'way', left, width, a: i, b: i + 1, round: [true, true, true, true], trim: [0, 0] };
        if (before) {
          const covers = (one: Piece, x: number) => one.left <= x + 1e-9 && one.left + one.width >= x - 1e-9;
          piece.round[0] = !covers(before, left);
          piece.round[1] = !covers(before, left + width);
          before.round[2] = !covers(piece, before.left + before.width);
          before.round[3] = !covers(piece, before.left);
          // The narrower of the two reaches over the seam.
          if (width < before.width) piece.trim[0] = -1;
          else before.trim[1] = 1;
        }
        pieces.push(piece);
        last.set(k, piece);
      }
    });
  }

  for (const one of pieces) {
    for (const other of pieces) {
      const meet = one.b === other.a && one.item !== other.item && one.left < other.left + other.width - 1e-9 && other.left < one.left + one.width - 1e-9;
      if (!meet) continue;
      // Whichever begins or ends here gives way. A bar that only gets wider here can't: half of it goes on.
      if (at[other.a] === sorted[other.item].from) other.trim[0] = CUT;
      else one.trim[1] = -CUT;
    }
  }

  const gaps: Places['gaps'] = [];
  let until = at[0];
  for (const item of sorted) {
    if (item.from > until) gaps.push({ a: place(until), b: place(item.from), minutes: item.from - until });
    until = Math.max(until, endOf(item));
  }

  const rows = sorted.map((item, k): Row => {
    const first = sorted.findIndex((other) => other.from === item.from);
    const next = starts.find((time) => time > item.from);
    const end = endOf(item) > item.from ? Math.min(endOf(item), next ?? Infinity) : (next ?? item.from);
    const under = (k - first) * min;
    const last = k === sorted.length - 1 || sorted[k + 1].from !== item.from;
    const below = next === undefined ? Math.max(total(y), y[place(item.from)] + under + min) : y[place(next)];
    return { item: k, a: place(item.from), under, b: place(end), room: last ? below - y[place(item.from)] - under : min };
  });

  // What begins is always printed, what ends only where there is room for it.
  const printed = starts.map(place);
  at.forEach((_, i) => {
    if (printed.every((other) => Math.abs(y[other] - y[i]) >= APART)) printed.push(i);
  });

  return { items: sorted, at, y, rows, pieces, gaps, printed: printed.sort((one, two) => one - two) };
}

/** Where a time stands, once `ys` says how far down each of the times is. Before the first and after the last it stays at the ends. */
export function yAt(at: readonly number[], ys: readonly number[], time: number) {
  'worklet';
  const last = at.length - 1;
  if (last < 1 || time <= at[0]) return ys[0] ?? 0;
  if (time >= at[last]) return ys[last];
  let i = 0;
  while (time > at[i + 1]) i++;
  return ys[i] + ((ys[i + 1] - ys[i]) * (time - at[i])) / (at[i + 1] - at[i]);
}

/** And back: which time stands there. */
export function timeAt(at: readonly number[], ys: readonly number[], y: number) {
  'worklet';
  const last = at.length - 1;
  if (last < 1 || y <= ys[0]) return at[0] ?? 0;
  if (y >= ys[last]) return at[last];
  let i = 0;
  while (y > ys[i + 1]) i++;
  return at[i] + ((at[i + 1] - at[i]) * (y - ys[i])) / Math.max(1e-6, ys[i + 1] - ys[i]);
}
