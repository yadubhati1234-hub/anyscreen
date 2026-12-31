import { clamp } from '../../foundation/math';

/** The bar's own height. */
export const HEIGHT = 64;
/** What it keeps free under itself, above whatever the phone has at its lower edge. */
export const under = (inset: number) => Math.max(inset, 16);
/** Between the end of a page and the bar, once it is scrolled down. */
const FREE = 24;
/** How much of a page's lower end the bar lies over. */
export const covers = (inset: number) => HEIGHT + under(inset) + FREE;

export const ICON = 24;
/** Between an icon and its label. */
export const APART = 8;
/** Between the marker's ends and what it holds. */
const SIDE = 17;
/** No tab gets narrower than a fingertip. */
const LEAST = 44;

/** Where every tab is while one of them is open. */
export type Layout = { x: number[]; width: number[] };

/** One layout for each tab that can be open. The open one takes what its label needs, the others share the rest. */
export function layOut(labels: readonly number[], room: number): Layout[] {
  const others = labels.length - 1;
  return labels.map((label, open) => {
    const wide = Math.min(ICON + APART + label + 2 * SIDE, room - others * LEAST);
    const narrow = (room - wide) / others;
    return {
      x: labels.map((_, i) => i * narrow + (i > open ? wide - narrow : 0)),
      width: labels.map((_, i) => (i === open ? wide : narrow)),
    };
  });
}

/** How much of a label fits into its tab. */
export const labelRoom = (width: number) => width - ICON - APART - 2 * SIDE;

/** How far each tab is open when the marker is at `place`: at 1.25, tab 1 is three quarters open and tab 2 a quarter. */
export function shares(place: number, count: number) {
  'worklet';
  const p = clamp(place, 0, count - 1);
  const list: number[] = [];
  for (let i = 0; i < count; i++) list.push(Math.max(0, 1 - Math.abs(p - i)));
  return list;
}

/** The mean of `values`, counting each by its share. Between two layouts this is a layout too: the tabs still fill the bar. */
export function blend(share: readonly number[], values: readonly number[]) {
  'worklet';
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += share[i] * values[i];
  return sum;
}

/** The tab at `x`. */
export function tabAt(x: number, layout: Layout) {
  'worklet';
  let at = 0;
  for (let i = 1; i < layout.x.length; i++) if (x >= layout.x[i]) at = i;
  return at;
}

/**
 * After a tap the marker goes ahead and the pages have to catch up. `called`: the app may not have heard yet, and the pages
 * may still be moving the other way. `coming`: on their way. `here`: they have arrived, or a hand has taken them elsewhere.
 */
export type Pages = 'here' | 'called' | 'coming';

export function pagesAfter(pages: Pages, now: number, before: number, target: number): Pages {
  'worklet';
  if (pages === 'here' || Math.abs(now - target) < 0.002 || (now - target) * (before - target) < 0) return 'here';
  const nearer = Math.abs(before - target) - Math.abs(now - target);
  if (nearer > 0.0005) return 'coming';
  return pages === 'coming' && nearer < -0.0005 ? 'here' : pages;
}
