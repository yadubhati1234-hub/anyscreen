import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Tells a value that the app has set from one of our own that comes back. While something moves, a value that was
 * reported can come back through the props only after the next one has gone out. Taken for a wish of the app, it would
 * stop a drag or a throw halfway.
 *
 * Call what it returns with every value you report. `onOther` runs when the app wants something else.
 */
export function useEcho<T>(value: T, onOther: (value: T) => void, same: (a: T, b: T) => boolean = Object.is) {
  const sent = useRef<T[]>([]);
  const before = useRef(value);
  useLayoutEffect(() => {
    if (same(value, before.current)) return;
    before.current = value;
    const own = sent.current.findIndex((v) => same(v, value));
    // They come back in the order they went out, so what was sent before it won't come any more.
    if (own >= 0) sent.current.splice(0, own + 1);
    else {
      sent.current = [];
      onOther(value);
    }
  });
  return useCallback((v: T) => {
    sent.current.push(v);
    if (sent.current.length > 200) sent.current.shift();
  }, []);
}
