/** Days are written "2027-01-15" and months "2027-01". Counting is done in UTC, so that no clock change can lose a day. */

const two = (n: number) => String(n).padStart(2, '0');
const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export const monthOf = (day: string) => day.slice(0, 7);

export function todayHere(now = new Date()) {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function addMonths(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  const all = y * 12 + (m - 1) + by;
  return `${Math.floor(all / 12)}-${two((((all % 12) + 12) % 12) + 1)}`;
}

/** How many months lie between two. */
export function monthsBetween(from: string, to: string) {
  const [[a, b], [c, d]] = [from, to].map((m) => m.split('-').map(Number));
  return (c - a) * 12 + (d - b);
}

/** The days of a month in weeks of seven. Places before the first and after the last are null. */
export function weeksOf(month: string, firstDay: number): (string | null)[][] {
  const [y, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const before = (utc(`${month}-01`).getUTCDay() - firstDay + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: before }, () => null);
  for (let d = 1; d <= count; d++) cells.push(`${month}-${two(d)}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** Column and row of a day in its month. */
export function placeOf(day: string, firstDay: number) {
  const first = (utc(`${monthOf(day)}-01`).getUTCDay() - firstDay + 7) % 7;
  const at = first + Number(day.slice(8)) - 1;
  return { column: at % 7, row: Math.floor(at / 7) };
}

export const inRange = (day: string, min?: string, max?: string) => (!min || day >= min) && (!max || day <= max);

export const format = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(utc(day.length === 7 ? `${day}-01` : day));

/** The seven names over the columns. */
export function weekdays(locale: string, firstDay: number, width: 'narrow' | 'short' | 'long') {
  // 4 January 2026 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => format(`2026-01-${two(4 + ((firstDay + i) % 7))}`, locale, { weekday: width }));
}
