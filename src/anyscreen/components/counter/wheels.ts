/**
 * Where the wheel for one place stands, 0 to 10, when the meter shows `now`. The last wheel turns evenly. Every other one
 * stands still, and is pushed on by one while the wheel to its right goes from nine to nought. `left` is how far there is to go:
 * while that is a lot the wheels turn softly into each other, and at the end every one of them stands straight.
 */
export function wheelAt(now: number, place: number, left = 0) {
  'worklet';
  let at = now % 10;
  for (let p = 1; p <= place; p++) {
    const turns = now / 10 ** p;
    const whole = Math.floor(turns);
    const soft = Math.max(0, (turns - whole - 0.9) * 10);
    const exact = Math.max(0, at - 9);
    at = (whole % 10) + exact + (soft - exact) * Math.min(1, left / (4 * 10 ** (p - 1)));
  }
  return at;
}
