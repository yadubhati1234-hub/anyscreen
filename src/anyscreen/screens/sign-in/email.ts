/** What is wrong with an email address, or null. Only what can be known without sending anything. */
export type Fault = 'empty' | 'no at' | 'two ats' | 'no ending' | null;

export function faultIn(address: string): Fault {
  const text = address.trim();
  if (!text) return 'empty';
  const [name, host, ...more] = text.split('@');
  if (host === undefined) return 'no at';
  if (more.length) return 'two ats';
  // `noor@.no`, `noor@posten` and `noor@posten.` all stop short of a place a letter could go.
  return name && !/\s/.test(text) && /^[^.]+(\.[^.]+)*\.[^.]{2,}$/.test(host) ? null : 'no ending';
}

/**
 * An address in the lines it is read in: who, then where. A long name breaks once more, at the dot, dash or underscore
 * nearest its middle, so that one long name doesn't make the whole address small.
 */
export function linesOf(address: string, longest = 14): string[] {
  const at = address.lastIndexOf('@');
  if (at < 1) return [address];
  const name = address.slice(0, at);
  const host = address.slice(at);
  if (name.length <= longest) return [name, host];
  const middle = name.length / 2;
  let best = 0;
  for (let i = 1; i < name.length; i++) {
    if (/[._+-]/.test(name[i - 1]) && Math.abs(i - middle) < Math.abs(best - middle)) best = i;
  }
  return best ? [name.slice(0, best), name.slice(best), host] : [name, host];
}
