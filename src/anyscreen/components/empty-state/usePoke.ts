import { useEffect, useRef } from 'react';

import { play } from '../../foundation';
import { another } from './another';

export type ArtProps = {
  /** The height, in points. */
  size?: number;
  haptics?: boolean;
};

/** Tells one of `jokes` at every poke, never the same twice in a row, and runs `arrive` once at the start. */
export function usePoke(jokes: (() => void)[], arrive: () => void, haptics: boolean) {
  const last = useRef(-1);
  const first = useRef(arrive);
  useEffect(() => {
    first.current();
  }, []);
  return () => {
    last.current = another(last.current, jokes.length, Math.random());
    if (haptics) play('notch');
    jokes[last.current]();
  };
}
