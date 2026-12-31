import { createContext } from 'react';
import type Animated from 'react-native-reanimated';
import { type AnimatedRef, scrollTo, type SharedValue } from 'react-native-reanimated';

export type Page = {
  scroll?: AnimatedRef<Animated.ScrollView>;
  /** Where the page is, while answers move. */
  at: SharedValue<number>;
  /** The number of the question that was tapped last. */
  tapped: SharedValue<number>;
};

type Group = { open: number[]; tap: (item: number) => void; page: Page };

export const GroupContext = createContext<Group | null>(null);
/** The number of an item. */
export const PlaceContext = createContext(0);

/** Scrolls by what an answer above the tapped question gained or lost, so that the question doesn't move. */
export function follow({ scroll, at, tapped }: Page, item: number, by: number) {
  'worklet';
  if (!scroll || item >= tapped.value) return;
  at.value += by;
  scrollTo(scroll, 0, Math.max(0, at.value), false);
}
