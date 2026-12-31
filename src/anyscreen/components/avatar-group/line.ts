/** How much of a disc the next one covers. */
const OVERLAP = 0.2;

/** Who has a disc of their own, how many are behind the "+4", and how wide the row is. It never says "+1": that takes as much room as the face. */
export function lineUp(people: number, max: number, size: number) {
  const shown = people <= max ? people : Math.max(1, max - 1);
  const more = people - shown;
  const discs = shown + (more ? 1 : 0);
  return { shown, more, width: discs ? lineUp.at(discs - 1, size) + size : 0 };
}

lineUp.at = (i: number, size: number) => Math.round(i * size * (1 - OVERLAP));
