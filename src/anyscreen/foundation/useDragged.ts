import { useEffect, useRef } from 'react';
import { Platform, type ViewInstance } from 'react-native';

/**
 * In a browser the end of a drag is also a click on what lay under the mouse when it began, so a row that has just been
 * pulled aside would open as well. Give `ref` to the view with the gesture, and call `drag` when the gesture starts.
 */
export function useDragged() {
  const ref = useRef<ViewInstance>(null);
  const dragged = useRef(false);
  const drag = useRef(() => {
    dragged.current = true;
  }).current;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as unknown as HTMLElement | null;
    const down = () => {
      dragged.current = false;
    };
    const click = (e: MouseEvent) => {
      if (dragged.current) e.stopPropagation();
      dragged.current = false;
    };
    node?.addEventListener('pointerdown', down, true);
    node?.addEventListener('click', click, true);
    return () => {
      node?.removeEventListener('pointerdown', down, true);
      node?.removeEventListener('click', click, true);
    };
  }, []);
  return { ref, drag };
}
