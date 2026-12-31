import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

type Hear = (key: string) => boolean;

/** Whoever listens, in the order in which they came. */
const ears: { current: Hear }[] = [];

function press(e: KeyboardEvent) {
  // With Ctrl or Command a key belongs to the browser.
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const writing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
  // In a field the arrows belong to the caret.
  if (writing && e.key !== 'Escape') return;
  for (let i = ears.length - 1; i >= 0; i--) {
    if (!ears[i].current(e.key)) continue;
    e.preventDefault();
    e.stopPropagation();
    return;
  }
}

/**
 * The keys of a keyboard in a browser, while `active`. What was opened last hears them first: say `true` to a key that
 * you have used, and nobody else gets it. On a phone nothing happens.
 */
export function useKeys(active: boolean, hear: Hear) {
  const latest = useRef(hear);
  useEffect(() => {
    latest.current = hear;
  });
  useEffect(() => {
    if (!active || Platform.OS !== 'web') return;
    if (!ears.length) window.addEventListener('keydown', press, true);
    ears.push(latest);
    return () => {
      ears.splice(ears.indexOf(latest), 1);
      if (!ears.length) window.removeEventListener('keydown', press, true);
    };
  }, [active]);
}
