/**
 * Where things stand that each want to be at `want`, but need `gap` between them and have to stay between `low` and `high`.
 * Those that get in each other's way all give way by the same amount.
 */
export function spread(want: readonly number[], gap: number, low: number, high: number) {
  'worklet';
  const order = want.map((_, i) => i).sort((a, b) => want[a] - want[b] || a - b);
  // Neighbours that would touch become one group, which stands in the middle of where its members want to be.
  const groups: { first: number; count: number; at: number }[] = [];
  for (let k = 0; k < order.length; k++) {
    let group = { first: k, count: 1, at: want[order[k]] - k * gap };
    while (groups.length && groups[groups.length - 1].at >= group.at) {
      const before = groups.pop()!;
      const count = before.count + group.count;
      group = { first: before.first, count, at: (before.at * before.count + group.at * group.count) / count };
    }
    groups.push(group);
  }
  const places = [...want];
  for (const { first, count, at } of groups) {
    const start = Math.max(low, Math.min(high - (want.length - 1) * gap, at));
    for (let k = first; k < first + count; k++) places[order[k]] = start + k * gap;
  }
  return places;
}
