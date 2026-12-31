/** One of `count` things, but never the `last` one again. `chance` is from 0 up to 1. */
export function another(last: number, count: number, chance: number) {
  if (last < 0 || last >= count) return Math.floor(chance * count);
  const next = Math.floor(chance * (count - 1));
  return next < last ? next : next + 1;
}
