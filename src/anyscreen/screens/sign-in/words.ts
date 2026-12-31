import type { SignInWords } from './useSignIn';

export type Words = SignInWords & {
  email: string;
  promise: string;
  send: string;
  sent: string;
  wrongAddress: string;
  change: (address: string) => string;
  code: string;
  again: string;
  againIn: (time: string) => string;
  /** Between the address and the other ways in. */
  or: string;
};

/** Everything the screen says by itself. Pass your own through `words` to translate it. */
export const english: Words = {
  email: 'Email',
  promise: 'We mail you a code, no password',
  send: 'Mail me a code',
  sent: 'We sent a code here',
  wrongAddress: 'Change',
  change: (address) => `Sent to ${address}. Change the address`,
  code: 'Code from the mail',
  again: 'Send a new one',
  againIn: (time) => `New code in ${time}`,
  or: 'or go on',
  empty: 'It has to go somewhere',
  noAt: 'There is no @ in it yet',
  twoAts: 'There is one @ too many',
  noEnding: 'The end is missing, such as .com',
  offline: 'No connection. Try again.',
  slow: 'Slow connection, still trying',
  resent: 'Sent. Only the new one works',
  done: 'You’re in',
};
