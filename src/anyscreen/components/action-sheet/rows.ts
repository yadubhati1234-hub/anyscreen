/** Which row is under `y`, or -1 beside them. `tops` are where the rows begin. */
export function rowAt(tops: readonly number[], height: number, y: number) {
  'worklet';
  for (let i = 0; i < tops.length; i++) if (y >= tops[i] && y < tops[i] + height) return i;
  return -1;
}
