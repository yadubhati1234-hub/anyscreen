function channels(hex: string) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** `hex` moved towards white (`lift` above 0) or black (below 0). */
export function shade(hex: string, lift: number) {
  const to = lift > 0 ? 255 : 0;
  return `rgb(${channels(hex)
    .map((c) => Math.round(c + (to - c) * Math.abs(lift)))
    .join(',')})`;
}

export function alpha(hex: string, a: number) {
  return `rgba(${channels(hex).join(',')},${a})`;
}

/** A colour on the way from one to the other: 0 is the first, 1 the second. Tones made like this stay in a theme's hue. */
export function between(from: string, to: string, t: number) {
  const end = channels(to);
  return `#${channels(from)
    .map((c, i) => Math.round(c + (end[i] - c) * t).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** From 0 (black) to 1 (white), as the eye weighs it. */
function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDark(hex: string) {
  return luminance(hex) < 0.02;
}

/** Near-black or white, whichever has more contrast on `hex`. */
export function readableOn(hex: string) {
  // Near-black has a luminance of 0.003, so this is where the two contrasts meet.
  return (luminance(hex) + 0.05) ** 2 > 1.05 * 0.053 ? '#0a0a0a' : '#ffffff';
}
