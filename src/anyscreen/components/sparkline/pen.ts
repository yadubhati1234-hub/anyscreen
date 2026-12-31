import { lineAt } from '../../foundation/line';

/** Old and new values in one row, and which stretch of it is in sight before and after. */
export type Run = { all: number[]; from: [number, number]; to: [number, number] };

/** Finds out whether the new values are the old ones gone on, with or without the first ones dropped. If not, null. */
export function carriedOn(before: readonly number[], now: readonly number[]): Run | null {
  for (let drop = 0; drop <= before.length - 2; drop++) {
    const kept = before.length - drop;
    if (now.length <= kept || !before.slice(drop).every((v, i) => v === now[i])) continue;
    const all = [...before, ...now.slice(kept)];
    return { all, from: [0, before.length - 1], to: [drop, all.length - 1] };
  }
  return null;
}

/** The heights at `count` even places of the stretch that is in sight at `t`, from 0 (before) to 1 (after). */
export function inSight({ all, from, to }: Run, count: number, t: number) {
  'worklet';
  const first = from[0] + (to[0] - from[0]) * t;
  const last = from[1] + (to[1] - from[1]) * t;
  const places: number[] = [];
  for (let i = 0; i < count; i++) places.push(lineAt(all, first + ((last - first) * i) / (count - 1)));
  return places;
}

/** The scale from the lowest to the highest, with something left when all are the same. */
export function scaleOf(values: readonly number[], min?: number, max?: number): [number, number] {
  const low = min ?? Math.min(...values);
  const high = max ?? Math.max(...values);
  return high > low ? [low, high] : [low - 1, high + 1];
}
