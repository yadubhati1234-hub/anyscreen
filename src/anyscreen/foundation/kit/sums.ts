/** The arithmetic behind the money, shop and travel pieces. Money is whole cents, so that nothing is lost in rounding. */
export const euro = (cents: number) => `${cents < 0 ? '−' : ''}€${(Math.abs(cents) / 100).toLocaleString('en-GB', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Typing an amount on a keypad: one dot, two places after it, no zeros in front. */
export function typed(text: string, key: string) {
  if (key === 'back') return text.slice(0, -1);
  if (key === '.') return text.includes('.') ? text : `${text || '0'}.`;
  if (/\.\d\d$/.test(text) || text.replace('.', '').length >= 7) return text;
  return text === '0' ? key : text + key;
}
export const centsOf = (text: string) => Math.round(Number(text || 0) * 100);

/** The check digit that every card number ends with. */
export function realCard(number: string) {
  const d = [...number.replace(/\D/g, '')].reverse().map(Number);
  if (d.length < 13) return false;
  return d.reduce((sum, n, i) => sum + (i % 2 ? (n * 2 > 9 ? n * 2 - 9 : n * 2) : n), 0) % 10 === 0;
}
export const brandOf = (number: string) => (/^4/.test(number) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(number) ? 'Mastercard' : /^3[47]/.test(number) ? 'Amex' : null);
export function spaced(number: string) {
  const d = number.replace(/\D/g, '');
  if (brandOf(d) === 'Amex') return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  return (d.slice(0, 16).match(/.{1,4}/g) ?? []).join(' ');
}
/** "MM / YY" as it is typed. A first digit above 1 can only be a month of its own. */
export function monthYear(text: string, before: string) {
  if (before.endsWith(' / ') && text.length < before.length) return text.replace(/\D/g, '').slice(0, 1);
  let d = text.replace(/\D/g, '').slice(0, 4);
  if (/^[2-9]/.test(d)) d = `0${d}`.slice(0, 4);
  return d.length >= 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}
export function expiry(text: string, now: Date): 'short' | 'wrong' | 'past' | null {
  const d = text.replace(/\D/g, '');
  if (d.length < 4) return 'short';
  const month = Number(d.slice(0, 2));
  if (month < 1 || month > 12) return 'wrong';
  return 2000 + Number(d.slice(2)) < now.getFullYear() || (2000 + Number(d.slice(2)) === now.getFullYear() && month < now.getMonth() + 1) ? 'past' : null;
}

export type Item = { price: number; count: number };
/** What a bag costs. Delivery is free from `free` cents on, counted after the code. */
export function total(items: Item[], percent: number, fast: boolean, { normal = 490, express = 900, free = 8000 } = {}) {
  const goods = items.reduce((a, i) => a + i.price * i.count, 0);
  const saved = Math.round((goods * percent) / 100);
  const delivery = !goods ? 0 : fast ? express : goods - saved >= free ? 0 : normal;
  return { goods, saved, delivery, all: goods - saved + delivery, missing: Math.max(0, free - (goods - saved)) };
}

/** Picking an arrival and a departure. Nights may not touch a taken one, and there is a least number of them. */
export type Stay = { from: number | null; to: number | null };
export function pickDay(stay: Stay, day: number, taken: (night: number) => boolean, least: number): Stay & { why?: 'short' | 'taken' } {
  if (stay.from === null || stay.to !== null || day <= stay.from) return taken(day) ? { ...stay, why: 'taken' } : { from: day, to: null };
  for (let n = stay.from; n < day; n++) if (taken(n)) return { ...stay, why: 'taken' };
  return day - stay.from < least ? { ...stay, why: 'short' } : { from: stay.from, to: day };
}
