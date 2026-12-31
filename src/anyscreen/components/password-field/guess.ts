/** What people choose first, and so what is tried first. */
const COMMON = 'password 123456 12345678 123456789 qwerty abc123 letmein welcome admin login iloveyou monkey dragon football baseball sunshine princess master shadow superman batman trustno1 hello freedom whatever starwars summer winter spring autumn love secret flower cookie pepper ginger charlie michael jordan jessica daniel thomas soccer hockey killer hunter ranger buster tigger banana cheese coffee orange purple silver golden diamond computer internet samsung google apple passwort hallo schatz azerty soleil bonjour'.split(' ');
const ROWS = ['abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm', 'qwertzuiopasdfghjklyxcvbnm', '01234567890'];
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

/** Guesses a second that a rented machine makes against a stolen list. */
const SPEED = 10;

const runs = (text: string) => ROWS.some((row) => row.includes(text) || row.includes([...text].reverse().join('')));

/** How many guesses it takes, as a power of ten. It looks for words, dates and patterns, the way a guesser does. */
export function guessesOf(password: string): number {
  let rest = password;
  let sum = 0;
  const pool = (/[a-z]/.test(password) ? 26 : 0) + (/[A-Z]/.test(password) ? 26 : 0) + (/\d/.test(password) ? 10 : 0) + (/[^a-zA-Z\d]/.test(password) ? 33 : 0);
  const one = Math.log10(Math.max(2, pool));
  while (rest) {
    const plain = [...rest.toLowerCase()].map((c) => LEET[c] ?? c).join('');
    const word = COMMON.filter((w) => rest.toLowerCase().startsWith(w) || plain.startsWith(w)).sort((a, b) => b.length - a.length)[0];
    if (word) {
      sum += 1.8 + (rest.slice(0, word.length) === word ? 0 : 0.6);
      rest = rest.slice(word.length);
      continue;
    }
    const same = rest.match(/^(.)\1{2,}/)?.[0].length ?? 0;
    let row = 0;
    for (let n = 3; n <= rest.length && runs(rest.slice(0, n).toLowerCase()); n++) row = n;
    if (same || row) {
      sum += 1.6 + Math.log10(Math.max(same, row));
      rest = rest.slice(Math.max(same, row));
      continue;
    }
    const year = rest.match(/^(19|20)\d\d/);
    if (year) {
      sum += 2.1;
      rest = rest.slice(4);
      continue;
    }
    // Letters that can be spoken are a word from some language or other. Ones that can't are guessed one by one.
    const letters = rest.match(/^[A-Z]?[a-z]{3,}/)?.[0] ?? '';
    const share = letters ? (letters.match(/[aeiouy]/gi)?.length ?? 0) / letters.length : 0;
    if (letters && share >= 0.2 && share <= 0.65) {
      sum += Math.min(one * letters.length, 2.4 + 0.42 * letters.length);
      rest = rest.slice(letters.length);
      continue;
    }
    sum += one;
    rest = rest.slice(1);
  }
  return sum;
}

export type Verdict = {
  /** 0 to 4. From 3 on it is good enough. */
  score: 0 | 1 | 2 | 3 | 4;
  /** From 0 to 1, for a bar. */
  share: number;
  /** How long it takes to guess, in seconds. */
  seconds: number;
};

const DAY = 86400;
const YEAR = 365.25 * DAY;

export function verdictOn(password: string): Verdict {
  if (!password) return { score: 0, share: 0, seconds: 0 };
  const power = guessesOf(password);
  // Found on average after half of them.
  const seconds = 10 ** (power - SPEED) / 2;
  const score = seconds < 60 ? 0 : seconds < 30 * DAY ? 1 : seconds < 50 * YEAR ? 2 : seconds < 1e5 * YEAR ? 3 : 4;
  return { score, share: Math.min(1, Math.max(0.04, (power - 4) / 20)), seconds };
}

export type SpanWords = { at_once: string; seconds: string; minutes: string; hours: string; days: string; months: string; years: string; ages: string };
export const ENGLISH_SPANS: SpanWords = { at_once: 'At once', seconds: 'seconds', minutes: 'minutes', hours: 'hours', days: 'days', months: 'months', years: 'years', ages: 'Not in your lifetime' };

/** "3 hours". Rounded, because it is an estimate. */
export function spanOf(seconds: number, words: SpanWords = ENGLISH_SPANS): string {
  if (seconds < 2) return words.at_once;
  const steps: [number, string][] = [[YEAR, words.years], [30 * DAY, words.months], [DAY, words.days], [3600, words.hours], [60, words.minutes], [1, words.seconds]];
  if (seconds >= 100 * YEAR) return words.ages;
  const i = steps.findIndex(([size]) => seconds >= 2 * size);
  const [size, name] = steps[i < 0 ? steps.length - 1 : i];
  const n = seconds / size;
  return `${n < 20 ? Math.round(n) : Math.round(n / 5) * 5} ${name}`;
}
