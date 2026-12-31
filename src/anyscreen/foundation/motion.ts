/**
 * Springs are written as `response` (seconds) and `ratio` (1 lands without bouncing), the way
 * SwiftUI writes them, so the same numbers carry over to a Swift, Kotlin or Flutter port.
 */
export function spring(response: number, ratio: number) {
  'worklet';
  const w = (2 * Math.PI) / response;
  return { mass: 1, stiffness: w * w, damping: 2 * ratio * w };
}

export const springs = {
  /** Closes the gap to a finger that is already moving, or presses a button in. */
  track: spring(0.16, 1),
  /** Small parts that slide between places: a thumb, a tab marker, a digit. */
  snap: spring(0.3, 0.86),
  /** Something let go. Pass the finger's `velocity` with it. */
  settle: spring(0.42, 0.82),
  /** Sheets, full-screen photos and other large surfaces. */
  sheet: spring(0.46, 0.9),
  /** A small arrival worth noticing. At most one of these on screen at a time. */
  pop: spring(0.36, 0.58),
} as const;
