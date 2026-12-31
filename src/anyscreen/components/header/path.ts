export type Path = {
  /** How far the page scrolls while the title goes from its place to the bar. */
  travel: number;
  /** Size in the bar against size on the page. */
  small: number;
  /** Where the title starts in the bar, against where it starts on the page. */
  aside: number;
};

/** Where the title is when the page has been scrolled by `y`: how far up, how far across, and how large. */
export function titleAt(y: number, { travel, small, aside }: Path) {
  'worklet';
  // It belongs to the bar, whatever the page does.
  if (!travel) return { up: 0, across: aside, scale: small };
  if (y <= 0) {
    // Pulled down, it goes with the page, and grows by a tenth at the very most.
    const pull = -y;
    return { up: pull, across: 0, scale: 1 + (0.1 * pull) / (pull + 160) };
  }
  const p = Math.min(1, y / travel);
  const left = 1 - p;
  // Up is exactly the finger. Across is ahead of it, so that the title is past the button before it is level with it.
  return { up: -Math.min(y, travel), across: aside * (1 - left * left * left), scale: small + (1 - small) * left };
}

/** Where a page left at `y` should come to rest. */
export function restAt(y: number, travel: number) {
  'worklet';
  if (y <= 0 || y >= travel) return y;
  return y < travel / 2 ? 0 : travel;
}

/**
 * How tall the contents of a list have to be made. A page that is only just longer than the screen would stop with the
 * title halfway to the bar, so it gets the few points that are missing. Any other page is left alone.
 */
export function leastHeight(content: number, view: number, travel: number) {
  return content > view && content < view + travel ? view + travel : 0;
}

/** The size a title of `width` is drawn at to fit in `room`, against the size it was asked for. Below 0.62 it is cut off. */
export function fit(width: number, room: number) {
  return width > room ? Math.max(0.62, room / width) : 1;
}
