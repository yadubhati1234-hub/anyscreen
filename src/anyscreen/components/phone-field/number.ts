import type { Country } from './countries';

const roomOf = (c: Country) => c.shape.split('#').length - 1;

/** The digits in their groups: "912 34 5". */
export function write(digits: string, shape: string): string {
  let i = 0;
  let out = '';
  for (const c of shape) {
    if (i >= digits.length) break;
    out += c === '#' ? digits[i++] : c;
  }
  return out;
}

/** What is still to come, in zeros, to be shown behind `write`: "00 000". */
export function rest(digits: string, shape: string): string {
  const all = write('0'.repeat(roomOf({ shape } as Country)), shape);
  return all.slice(write(digits, shape).length);
}

export const complete = (digits: string, c: Country) => digits.length >= (c.least ?? roomOf(c));

/**
 * Reads whatever was typed or pasted. With a plus or two zeros at the front it finds the country too, and it leaves out the
 * zero that people dial at home. Italy keeps its zero.
 */
export function read(text: string, now: Country, all: readonly Country[]): { country: Country; digits: string } {
  const abroad = /^\s*(\+|00)/.test(text);
  let digits = text.replace(/\D/g, '');
  let country = now;
  if (abroad) {
    if (text.trim().startsWith('00')) digits = digits.slice(2);
    const fits = all.filter((c) => digits.startsWith(c.code)).sort((a, b) => b.code.length - a.code.length);
    const found = fits.find((c) => c.iso === now.iso) ?? (fits[0]?.code === '1' ? fits.find((c) => c.iso === 'US') : fits[0]);
    // Not enough of it yet to know the country.
    if (!found) return { country: now, digits: '' };
    country = found;
    digits = digits.slice(found.code.length);
  }
  if (country.iso !== 'IT') digits = digits.replace(/^0+/, '');
  return { country, digits: digits.slice(0, roomOf(country)) };
}
