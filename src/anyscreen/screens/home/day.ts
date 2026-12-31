import type { Person } from '../../components/avatar';

/** One thing that happens at a time. */
export type Job = {
  id: string;
  /** "09:30", with two digits for the hour. */
  at: string;
  /** One short word, because it is the headline: "Van". */
  what: string;
  /** What you have to know to do it, in one line. */
  more: string;
  /** What you say when it is done: "We have it". */
  done: string;
  /** The names of the people who do it. */
  who: readonly string[];
};
export type Box = { number: number; room: string; holds: string };
export type Helper = Person & { does: string };
export type Day = {
  /** "Saturday 17 January" */
  date: string;
  jobs: readonly Job[];
  /** The ones that are packed. */
  boxes: readonly Box[];
  /** How many there will be in all. */
  total: number;
  helpers: readonly Helper[];
};

/** The one thing to do now, and what comes after it. Earliest first, whatever order they came in. */
export function inOrder(jobs: readonly Job[]): { now?: Job; next: Job[] } {
  const [now, ...next] = [...jobs].sort((a, b) => a.at.localeCompare(b.at));
  return { now, next };
}

/** As large as the page allows, for the longer of the two lines. A capital is counted as wide as a digit. */
export function sizeFor(lines: readonly string[], width: number, most: number) {
  const longest = Math.max(...lines.map(wide));
  return Math.floor(Math.min(most, width / longest));
}

/** Roughly how wide a word is in a semibold sans, in ems. On the generous side, since the typeface differs from phone to phone. */
function wide(word: string) {
  let sum = 0;
  for (const c of word) sum += /[mwMW]/.test(c) ? 0.88 : /[ijltfr:.,'I ]/.test(c) ? 0.34 : 0.61;
  return sum;
}
