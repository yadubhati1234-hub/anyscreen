import { useEffect, useRef } from 'react';
import { Platform, type ViewInstance } from 'react-native';

/**
 * Lets a page scroll from on top of something that can be held, also in a browser on a phone, where a finger would go on
 * scrolling after the hold. Give the ref to the view with the gesture, and the gesture `touchAction: 'pan-y'`.
 */
export function useStill(held: () => boolean) {
  const ref = useRef<ViewInstance>(null);
  const ask = useRef(held);
  ask.current = held;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as unknown as HTMLElement | null;
    const stop = (e: TouchEvent) => {
      if (ask.current() && e.cancelable) e.preventDefault();
    };
    node?.addEventListener('touchmove', stop, { passive: false });
    return () => node?.removeEventListener('touchmove', stop);
  }, []);
  return ref;
}
