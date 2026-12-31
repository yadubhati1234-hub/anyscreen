import { makeMutable, type SharedValue } from 'react-native-reanimated';

/** The colour in one chip. */
export type Drop = {
  /** 0 none, 1 all of it covered. */
  flood: SharedValue<number>;
  /** Where the finger was, and the colour comes from. */
  spot: SharedValue<{ x: number; y: number }>;
};

export function makeDrop(chosen: boolean): Drop {
  return { flood: makeMutable(chosen ? 1 : 0), spot: makeMutable({ x: 20, y: 20 }) };
}
