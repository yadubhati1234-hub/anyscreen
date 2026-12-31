/** What is left, as "4:12:33", or "2 d 04:12" from two days on. Never below zero. */
export function timeLeft(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const [days, hours, minutes, seconds] = [Math.floor(s / 86400), Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  if (days >= 2) return `${days} d ${two(hours % 24)}:${two(minutes)}`;
  return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}
