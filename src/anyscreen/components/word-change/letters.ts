/** One letter and the place it stands in, in points from the top left of the text. */
export type Spot = Piece & { y: number };
/** `width` is only there for a whole line that moves as one piece, so that it isn't wrapped again. */
type Piece = { char: string; x: number; width?: number };

export type Pairing = {
  /** For each new letter, the old one that travels there, or -1. */
  source: number[];
  /** For each new letter without a source, the old one it splits off from, or -1 to rise out of the baseline. */
  splits: number[];
  /** For each old letter that travels nowhere, the new place of its twin, which it melts into, or -1 to sink. */
  joins: number[];
};

/** Accents, joiners and variation marks belong to the letter before them. */
const LETTER = /[\ud800-\udbff][\udc00-\udfff]|[\s\S]/g;
const CLINGS = /^(?:[\u0300-\u036f\u0483-\u0489\u20d0-\u20f0\ufe00-\ufe0f\u200d]|\ud83c[\udffb-\udfff])/;
/** Scripts that join their letters, reorder them or run from the right. A line of these moves as one piece. */
const WHOLE = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff\ufb1d-\ufdff\ufe70-\ufeff]/;

export function graphemes(text: string) {
  const out: string[] = [];
  for (const c of text.match(LETTER) ?? []) {
    const last = out.length - 1;
    if (last >= 0 && (CLINGS.test(c) || out[last].endsWith('\u200d'))) out[last] += c;
    else out.push(c);
  }
  return out;
}

/** Everything `layOut` wants the width of. */
export function toMeasure(text: string) {
  const all = new Set<string>();
  for (const paragraph of text.split('\n')) {
    let sofar = '';
    for (const char of graphemes(paragraph)) all.add((sofar += char)).add(char);
  }
  return [...all];
}

type Line = { text: string; width: number; letters: Piece[] };

/**
 * Breaks `text` into lines no wider than `room` and finds every letter in them. A letter begins where the text up to and
 * including it ends, less its own width. That way the kerning with the letter before is already in it.
 */
export function layOut(text: string, room: number, measured: (part: string) => number): Line[] {
  return text.split('\n').flatMap((paragraph) => {
    const chars = graphemes(paragraph);
    const ends: number[] = [];
    let sofar = '';
    for (const char of chars) ends.push(measured((sofar += char)));
    const starts = chars.map((char, i) => ends[i] - measured(char));

    const lines: Line[] = [];
    let from = 0;
    while (from < chars.length) {
      let to = chars.length;
      // Platforms round a width up to whole pixels, so a line that fits exactly can measure a little more.
      while (to > from && ends[to - 1] - starts[from] > room + 1) {
        const space = chars.lastIndexOf(' ', to - 1);
        if (space <= from) {
          // One word wider than the room. It sticks out rather than being cut in two.
          to = chars.indexOf(' ', from + 1);
          if (to < 0) to = chars.length;
          break;
        }
        to = space;
      }
      const line = chars.slice(from, to).join('');
      const width = ends[to - 1] - starts[from];
      const letters: Piece[] = WHOLE.test(line)
        ? [{ char: line, x: 0, width: width + 2 }]
        : chars.slice(from, to).map((char, i) => ({ char, x: starts[from + i] - starts[from] }));
      lines.push({ text: line, width, letters: letters.filter((l) => l.char.trim()) });
      from = to < chars.length ? to + 1 : to;
    }
    return lines.length ? lines : [{ text: '', width: 0, letters: [] }];
  });
}

/**
 * Decides which letter goes where. First the longest run of letters that keep their order, so those never cross. Then
 * whatever is left takes the nearest place. Nothing travels further than `reach`. `idle` marks old letters that were on
 * their way out: they can be called back, but only once the others have chosen.
 */
export function pair(from: readonly Spot[], to: readonly Spot[], reach: number, idle: (i: number) => boolean = () => false): Pairing {
  const far = (i: number, j: number) => Math.hypot(from[i].x - to[j].x, from[i].y - to[j].y);
  const same = (i: number, j: number) => from[i].char === to[j].char && far(i, j) <= reach;
  const source = to.map(() => -1);
  const used = from.map(() => false);
  const take = (i: number, j: number) => {
    source[j] = i;
    used[i] = true;
  };

  const n = from.length;
  const m = to.length;
  // Among equally long runs the nearer letters win. The distance is too small a part to ever outweigh a letter.
  const worth = (i: number, j: number) => (same(i, j) && !idle(i) ? 1 - (0.5 * far(i, j)) / (reach * Math.min(n, m)) : 0);
  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const w = worth(i, j);
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], w ? w + best[i + 1][j + 1] : 0);
    }
  }
  for (let i = 0, j = 0; i < n && j < m; ) {
    const w = worth(i, j);
    if (w && best[i][j] === w + best[i + 1][j + 1]) take(i++, j++);
    else if (best[i][j] === best[i + 1][j]) i++;
    else j++;
  }

  const rest: [i: number, j: number, distance: number][] = [];
  from.forEach((_, i) => to.forEach((_, j) => !used[i] && source[j] < 0 && same(i, j) && rest.push([i, j, far(i, j)])));
  rest.sort((a, b) => a[2] - b[2]);
  for (const [i, j] of rest) if (!used[i] && source[j] < 0) take(i, j);

  const nearest = (count: number, ok: (k: number) => boolean, distance: (k: number) => number) => {
    let found = -1;
    for (let k = 0; k < count; k++) if (ok(k) && (found < 0 || distance(k) < distance(found))) found = k;
    return found;
  };
  return {
    source,
    splits: to.map((_, j) => (source[j] >= 0 ? -1 : nearest(n, (i) => same(i, j) && !idle(i), (i) => far(i, j)))),
    joins: from.map((_, i) => (used[i] || idle(i) ? -1 : nearest(m, (j) => same(i, j), (j) => far(i, j)))),
  };
}
