import { useCallback, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import type Animated from 'react-native-reanimated';
import { type SharedValue, useAnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';

import { leastHeight } from './path';
import { useRest } from './useRest';

export type Heights = {
  /** Everything above the content, with the title on the page and with the title in the bar. */
  open: number;
  shut: number;
  /** How far the page scrolls from one to the other. */
  travel: number;
  /** The lower edge of what stays where it is when the page is pulled down. */
  edge: number;
};

/** Spread this on your own list. It has to be an animated one: `Animated.ScrollView`, `Animated.FlatList`. */
export type Scroll = {
  /** Every kind of list has its own type of ref. This one fits them all. */
  ref: never;
  scrollEventThrottle: number;
  snapToOffsets?: number[];
  snapToEnd: false;
  scrollIndicatorInsets: { top: number };
  contentContainerStyle: { paddingTop: number; minHeight?: number };
  style: { flex: 1; opacity: number };
  onLayout: (e: LayoutChangeEvent) => void;
  onContentSizeChange: (width: number, height: number) => void;
};

export type HeaderLink = {
  scroll: Scroll;
  /** How far the page is scrolled. */
  y: SharedValue<number>;
  /** How far something else, such as a `PullDrop`, has moved the list down. A large title goes with it. */
  pulled: SharedValue<number>;
  heights: Heights | null;
  setHeights: (heights: Heights) => void;
};

/** Ties a `Header` to a list of your own: spread `scroll` on the list and give the whole thing to the `Header`. */
export function useHeader(): HeaderLink {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const y = useScrollOffset(ref);
  const pulled = useSharedValue(0);
  const [heights, set] = useState<Heights | null>(null);
  const [view, setView] = useState(0);
  const [least, setLeast] = useState(0);
  const travel = heights?.travel ?? 0;
  useRest(ref, travel);

  const setHeights = useCallback((next: Heights) => {
    set((now) => (now && now.open === next.open && now.shut === next.shut && now.travel === next.travel && now.edge === next.edge ? now : next));
  }, []);

  return useMemo(
    () => ({
      y,
      pulled,
      heights,
      setHeights,
      scroll: {
        ref: ref as never,
        scrollEventThrottle: 1,
        snapToOffsets: travel ? [0, travel] : undefined,
        snapToEnd: false as const,
        scrollIndicatorInsets: { top: heights?.shut ?? 0 },
        contentContainerStyle: { paddingTop: heights?.open ?? 0, minHeight: least || undefined },
        // The first frame doesn't know yet where the content begins.
        style: { flex: 1 as const, opacity: heights ? 1 : 0 },
        onLayout: (e: LayoutChangeEvent) => {
          setView(e.nativeEvent.layout.height);
          setLeast(0);
        },
        onContentSizeChange: (_: number, height: number) => {
          const need = leastHeight(height, view, travel);
          if (need) setLeast(need);
        },
      },
    }),
    [ref, y, pulled, heights, setHeights, view, least, travel],
  );
}
