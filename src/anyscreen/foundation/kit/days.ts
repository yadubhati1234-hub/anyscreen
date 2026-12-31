/** A streak is a list of days that were kept, by their number since 1970 in local time. */
export type Kept = Record<number, 'done' | 'frozen'>;

export const dayOf = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);
/** Noon, so that a change of the clocks never moves it to another day. */
export const dateOf = (day: number) => new Date(new Date(day * 86_400_000).getUTCFullYear(), new Date(day * 86_400_000).getUTCMonth(), new Date(day * 86_400_000).getUTCDate(), 12);
/** 0 for Monday. */
export const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;

/** Days in a row up to `today`, or up to yesterday while today is still open. A frozen day holds the row together but doesn't count. */
export function rowOf(kept: Kept, today: number) {
  let day = kept[today] ? today : today - 1;
  let count = 0;
  while (kept[day]) {
    if (kept[day] === 'done') count += 1;
    day -= 1;
  }
  return count;
}

/** What a freeze on yesterday would save: 0 when yesterday was kept or there is nothing before it. */
export const lostOf = (kept: Kept, today: number) => (kept[today - 1] ? 0 : rowOf({ ...kept, [today - 1]: 'frozen' }, today));
