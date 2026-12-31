/** Which of two lines is on top from one point to the next: the area between them as two paths, split where they cross. */
export function between(upper: readonly number[], lower: readonly number[], step: number) {
  'worklet';
  // Fine steps along both lines. At a crossing both shapes close in one point.
  let over = '';
  let under = '';
  const n = Math.min(upper.length, lower.length);
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = [upper[i] - lower[i], upper[i + 1] - lower[i + 1]];
    const [x, x1] = [i * step, (i + 1) * step];
    if (a * b < 0) {
      const t = a / (a - b);
      const [xm, ym] = [x + t * step, upper[i] + t * (upper[i + 1] - upper[i])];
      const first = `M${x.toFixed(1)} ${upper[i].toFixed(1)}L${xm.toFixed(1)} ${ym.toFixed(1)}L${x.toFixed(1)} ${lower[i].toFixed(1)}Z`;
      const second = `M${xm.toFixed(1)} ${ym.toFixed(1)}L${x1.toFixed(1)} ${upper[i + 1].toFixed(1)}L${x1.toFixed(1)} ${lower[i + 1].toFixed(1)}Z`;
      // On a screen a smaller y is higher.
      if (a < 0) {
        over += first;
        under += second;
      } else {
        under += first;
        over += second;
      }
    } else {
      // A little overlap, so that no seam shows between two pieces.
      const end = (x1 + 0.3).toFixed(1);
      const piece = `M${x.toFixed(1)} ${upper[i].toFixed(1)}L${end} ${upper[i + 1].toFixed(1)}V${lower[i + 1].toFixed(1)}L${x.toFixed(1)} ${lower[i].toFixed(1)}Z`;
      if (a + b < 0) over += piece;
      else under += piece;
    }
  }
  return { over: over || 'M0 0', under: under || 'M0 0' };
}

/** What had come together by each day. */
export function runningSum(values: readonly number[]) {
  let sum = 0;
  return values.map((v) => (sum += v));
}
