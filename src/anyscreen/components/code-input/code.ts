export type Phase = 'typing' | 'checking' | 'right';

/** What the drawing is told. The text field and the checking are in `CodeInput`. */
export type FieldProps = {
  full: number;
  height: number;
  length: number;
  value: string;
  /** The value before this one. */
  before: string;
  phase: Phase;
  /** Goes up by one with every wrong code. */
  misses: number;
  focused: boolean;
  color?: string;
  haptics: boolean;
};

/** How long a pasted code takes to run in, in milliseconds. */
export const RUN = 200;

/**
 * What the field holds after the hidden input reported `text`. Takes a whole message as well as single keys,
 * because people paste "Your code is 482 913".
 */
export function read(text: string, before: string, length: number) {
  const digits = text.replace(/\D/g, '');
  if (digits.length <= length) return digits;
  // More digits than fit: the code is what was added to a full field, or else the first run of the right length.
  if (before && digits.startsWith(before)) return digits.slice(before.length).slice(0, length);
  return text.match(new RegExp(`(?<!\\d)\\d{${length}}(?!\\d)`))?.[0] ?? digits.slice(0, length);
}

/** How many characters `a` and `b` have in common from the left. */
export function shared(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}
