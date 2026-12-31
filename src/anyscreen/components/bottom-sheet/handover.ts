/**
 * Splits a finger's movement between a list and the sheet it lies in. `d` is how far the finger moved, down is
 * positive. `room` is how far the sheet is below its highest stop, `scrolled` how far the list is from its top.
 *
 * Down: the list goes back to its top, then takes the sheet along. Up: the sheet rises to its highest stop, then the
 * list scrolls. Nothing is lost on the way, so the content stays under the finger through the change.
 */
export function share(d: number, room: number, scrolled: number) {
  'worklet';
  const list = d > 0 ? Math.min(d, Math.max(0, scrolled)) : Math.min(0, d + Math.max(0, room));
  return { list, sheet: d - list };
}

/**
 * For how many more touches the list is put where it belongs after the sheet has moved. On Android a scroll view
 * measures the finger against itself, and it has only just moved along with the sheet, so its next step is too short.
 */
export const LED = 3;

/** How long the list stays led: counted afresh whenever the sheet moves. */
export function ledAfter(sheet: number, led: number) {
  'worklet';
  return sheet !== 0 ? LED : Math.max(0, led - 1);
}
