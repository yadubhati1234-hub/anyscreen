/** How much `now` is above or below `before`, as a share. `null` if there was nothing to compare with. */
export const changeOf = (now: number, before: number) => (before ? (now - before) / Math.abs(before) : null);

/** "12%", or "3.4%" while a tenth still says something. */
export function percent(change: number): string {
  const p = Math.abs(change) * 100;
  return `${p < 10 && Math.round(p * 10) % 10 ? p.toFixed(1) : Math.round(p)}%`;
}
