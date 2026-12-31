import { useMemo } from 'react';
import { type SharedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { springs } from './motion';
import { mouse } from './mouse';

type Hover = {
  /** 0 without the mouse and 1 under it. */
  over: SharedValue<number>;
  /** Spread these over the view that should notice it. Empty where there is no mouse. */
  hover: { onPointerEnter?: () => void; onPointerLeave?: () => void };
};

/** Lets something answer a mouse before it is clicked. On a phone it stays at 0. */
export function useHover(): Hover {
  const over = useSharedValue(0);
  return useMemo(() => {
    const go = (to: number) => () => {
      over.value = withSpring(to, springs.snap);
    };
    return { over, hover: mouse ? { onPointerEnter: go(1), onPointerLeave: go(0) } : {} };
  }, [over]);
}

/** The same for several things that one view draws, such as the tabs of a bar: which of them the mouse is on, or -1. */
export function useHoverAt() {
  const at = useSharedValue(-1);
  return useMemo(() => {
    const hover = (i: number): Hover['hover'] =>
      mouse
        ? {
            onPointerEnter: () => {
              at.value = i;
            },
            onPointerLeave: () => {
              if (at.value === i) at.value = -1;
            },
          }
        : {};
    return { at, hover };
  }, [at]);
}
