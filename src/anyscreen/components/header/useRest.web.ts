import { useEffect } from 'react';
import type Animated from 'react-native-reanimated';
import { type AnimatedRef, cancelAnimation, scrollTo, useAnimatedReaction, useSharedValue, withSpring } from 'react-native-reanimated';

import { springs } from '../../foundation';
import { restAt } from './path';

/** Browsers don't know `snapToOffsets`, so when the page has come to a stop halfway, it is taken to the nearer end. */
export function useRest(ref: AnimatedRef<Animated.ScrollView>, travel: number) {
  const to = useSharedValue<number | null>(null);
  useAnimatedReaction(
    () => to.value,
    (y) => {
      if (y !== null) scrollTo(ref, 0, y, false);
    },
    [ref],
  );

  useEffect(() => {
    const page = (ref.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!page || !travel) return;
    const stopped = () => {
      const rest = restAt(page.scrollTop, travel);
      if (to.value !== null || Math.abs(rest - page.scrollTop) < 0.5) return;
      to.value = page.scrollTop;
      to.value = withSpring(rest, springs.snap, () => {
        to.value = null;
      });
    };
    const taken = () => {
      cancelAnimation(to);
      to.value = null;
    };
    // Unlike a pause in `scroll`, this waits for the finger to be gone.
    page.addEventListener('scrollend', stopped);
    page.addEventListener('touchstart', taken, { passive: true });
    page.addEventListener('wheel', taken, { passive: true });
    return () => {
      page.removeEventListener('scrollend', stopped);
      page.removeEventListener('touchstart', taken);
      page.removeEventListener('wheel', taken);
    };
  }, [ref, travel, to]);
}
