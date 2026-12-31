/** Days are counted from 1 January 1970, and written as "2027-01-15". No clock is involved, so no time zone can move one. */
const DAY = 86_400_000;

export const dayOf = (iso: string) => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY);
export const isoOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
/** Today where the phone is. */
export const todayHere = (now = new Date()) => Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);

/** 0 for Sunday to 6 for Saturday. */
export const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7;
/** The first day of the week that a day is in. */
export const startOf = (day: number, firstDay: number) => day - ((weekdayOf(day) - firstDay + 7) % 7);

/** Months counted through all years, so that they can be compared and stepped. */
export function monthOf(day: number) {
  const date = new Date(day * DAY);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
}
export const firstOf = (month: number) => Math.round(Date.UTC(Math.floor(month / 12), month % 12, 1) / DAY);

/** The names a language has for them. */
export function namesIn(locale?: string) {
  const say = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return (day: number) => format.format(day * DAY);
  };
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const share = new Intl.NumberFormat(locale, { style: 'percent' });
  const month = say({ month: 'long' });
  return {
    letter: say({ weekday: 'narrow' }),
    month: (m: number) => {
      const name = month(firstOf(m));
      return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
    },
    number: (day: number) => number.format(new Date(day * DAY).getUTCDate()),
    full: say({ weekday: 'long', day: 'numeric', month: 'long' }),
    share: (part: number) => share.format(part),
  };
}
