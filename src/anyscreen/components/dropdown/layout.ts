import { clamp } from '../../foundation/math';

export type Option = {
  value: string;
  label: string;
  /** A quiet line under it. */
  detail?: string;
  /** A word or number at the end of the row: a price, a time. */
  aside?: string;
  disabled?: boolean;
};
export type Group = { title: string; options: readonly Option[] };

/** What the list is made of, from top to bottom. */
export type Entry = { key: string; top: number; height: number } & ({ title: string; option?: undefined } | { title?: undefined; option: Option });

/** Between the edge of the list and what is in it: its slab, and its text. */
export const PAD = 6;
export const INSET = 18;

export type Sizes = { row: number; detail: number; title: number };

export function sizesOf(size: number, zoom: number): Sizes {
  return { row: Math.max(46, Math.round(size * zoom * 1.5)), detail: Math.round(20 * zoom), title: Math.round(38 * zoom) };
}

const isGroup = (one: Option | Group): one is Group => 'options' in one;
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Every option, whatever group it is in. */
export function flatten(options: readonly (Option | Group)[]): Option[] {
  return options.flatMap((one) => (isGroup(one) ? [...one.options] : [one]));
}

/** Gives every option and title its place. With a `query`, only the options that have it at the start of a word. */
export function lay(options: readonly (Option | Group)[], sizes: Sizes, query = ''): { entries: Entry[]; height: number } {
  const wanted = plain(query.trim());
  const fits = (one: Option) => !wanted || ` ${plain(one.label)}`.includes(` ${wanted}`);
  const entries: Entry[] = [];
  let top = PAD;
  const add = (option: Option) => {
    if (!fits(option)) return;
    const height = sizes.row + (option.detail ? sizes.detail : 0);
    entries.push({ key: option.value, top, height, option });
    top += height;
  };
  for (const one of options) {
    if (!isGroup(one)) add(one);
    else if (one.options.some(fits)) {
      entries.push({ key: `title ${one.title}`, top, height: sizes.title, title: one.title });
      top += sizes.title;
      one.options.forEach(add);
    }
  }
  return { entries, height: top + PAD };
}

export type Box = { x: number; y: number; width: number; height: number };

type Asked = {
  /** The word on the page. */
  home: Box;
  /** The middle of the chosen row, from the top of the list. */
  middle: number;
  /** The height of a row, and of what stands still above the rows. */
  row: number;
  head: number;
  /** All of the list, and how much of it has to be seen even where there is no room around the word. */
  size: { width: number; height: number };
  least: number;
  room: Box;
};

/**
 * The window through which the list is seen, and how far the list is scrolled in it. The chosen row lies over the word
 * wherever it can. A list that fits on the screen is always seen whole, so close to an edge it moves, and the word with it.
 * So does a longer one, if the word is so close to an edge that less than `least` would be seen.
 */
export function place({ home, middle, row, head, size, least, room }: Asked): Box & { scroll: number } {
  const end = room.y + room.height;
  // The word can be where the list may not go, such as behind the keyboard.
  const half = row / 2 + PAD;
  const natural = clamp(home.y + home.height / 2, room.y + head + half, end - half) - middle;
  const from = clamp(natural, room.y, end);
  const seen = Math.min(natural + size.height, end) - from;
  const height = Math.min(size.height, room.height, Math.max(seen, size.height <= room.height ? size.height : least));
  const y = clamp(from, room.y, end - height);
  const width = Math.min(size.width, room.width);
  return {
    x: clamp(home.x - INSET, room.x, room.x + room.width - width),
    y,
    width,
    height,
    scroll: clamp(y - natural, 0, size.height - height),
  };
}

/** The option at height `y` in the list, or -1 on a title, a disabled one or outside. */
export function optionAt(tops: readonly { top: number; height: number; open: boolean }[], y: number) {
  'worklet';
  for (let i = 0; i < tops.length; i++) if (y >= tops[i].top && y < tops[i].top + tops[i].height) return tops[i].open ? i : -1;
  return -1;
}
