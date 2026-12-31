/** Shadows for whatever lies above the page. Put them on a view outside the one that clips. */
export const shadows = {
  /** A card of `raised` on `canvas`. At night the card is lighter than the page, and needs none. */
  card: '0px 1px 2px rgba(16,18,24,0.05), 0px 6px 20px -4px rgba(16,18,24,0.07)',
  /** Lying on the page. */
  resting: '0px 1px 2px rgba(0,0,0,0.14), 0px 4px 12px -2px rgba(0,0,0,0.14)',
  /** Picked up, or floating over the page. */
  lifted: '0px 2px 4px rgba(0,0,0,0.12), 0px 18px 36px -8px rgba(0,0,0,0.32)',
  /** Sheets, menus and bars. */
  raised: '0px 0px 0px 0.5px rgba(0,0,0,0.08), 0px 12px 48px -4px rgba(0,0,0,0.2)',
} as const;
