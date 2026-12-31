import { useMemo, useRef } from 'react';
import type { PointerEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { mouse } from './mouse';

/**
 * Lets a chart that is drawn as a whole answer a mouse: which of its parts is under it, or -1. `which` is told where the
 * mouse is in the view that gets `hover`, in points. On a phone it stays at -1.
 */
export function useHoverOn(which: (x: number, y: number) => number) {
  const at = useSharedValue(-1);
  const latest = useRef(which);
  latest.current = which;
  return useMemo(
    () => ({
      at,
      hover: mouse
        ? {
            onPointerMove: (e: PointerEvent) => {
              // While something is pulled, the hand decides.
              if (e.nativeEvent.buttons) return;
              const { left, top } = (e.currentTarget as unknown as HTMLElement).getBoundingClientRect();
              at.value = latest.current(e.nativeEvent.clientX - left, e.nativeEvent.clientY - top);
            },
            onPointerLeave: () => {
              at.value = -1;
            },
          }
        : {},
    }),
    [at],
  );
}
