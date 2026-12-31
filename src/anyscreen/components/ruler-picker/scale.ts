import type { SharedValue } from 'react-native-reanimated';

/** What every look needs to know to draw the scale. */
export type Scale = {
  /** Where it is, in steps from `min`. */
  position: SharedValue<number>;
  /** The last step. */
  count: number;
  /** The step it is on now. */
  index: number;
  width: number;
  spacing: number;
  /** Of the ruler, in points. */
  height: number;
  majorEvery: number;
  min: number;
  step: number;
};

/** The numbered marks that are on the screen, or about to be, counted from `min`. */
export function majorsNear({ index, width, spacing, majorEvery, count }: Pick<Scale, 'index' | 'width' | 'spacing' | 'majorEvery' | 'count'>) {
  const centre = Math.round(index / majorEvery);
  const reach = Math.ceil(width / (spacing * majorEvery) / 2) + 2;
  const out: number[] = [];
  for (let m = Math.max(0, centre - reach); m <= Math.min(centre + reach, Math.floor(count / majorEvery)); m++) out.push(m);
  return out;
}
