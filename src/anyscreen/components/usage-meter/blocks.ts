/** A block with soft corners, as far as `end` lets it be seen. Cut off, it ends in a straight edge. */
function block(x: number, wide: number, tall: number, corner: number, end: number) {
  'worklet';
  const r = Math.min(corner, wide / 2);
  const n = (v: number) => v.toFixed(2);
  if (end - x < r) return '';
  const start = `M${n(x + r)} 0`;
  const left = `H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(tall - r)}V${r}A${r} ${r} 0 0 1 ${n(x + r)} 0Z`;
  if (end < x + wide - r) return `${start}H${n(end)}V${tall}${left}`;
  return `${start}H${n(x + wide - r)}A${r} ${r} 0 0 1 ${n(x + wide)} ${r}V${n(tall - r)}A${r} ${r} 0 0 1 ${n(x + wide - r)} ${tall}${left}`;
}

/**
 * The blocks from `from` to `to` as one SVG path. `room` blocks fit on `width`, and it need not be a whole number: while it
 * grows, the blocks squeeze together and new ones come in from the right.
 */
export function blocks(from: number, to: number, room: number, width: number, tall: number, gap: number, corner: number) {
  'worklet';
  const each = (width + gap) / room;
  let d = '';
  for (let i = Math.max(0, Math.floor(from)); i < Math.min(to, room); i++) {
    const x = i * each;
    d += block(x, each - gap, tall, corner, x + Math.min(1, to - i) * (each - gap));
  }
  return d;
}
