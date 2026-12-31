import { useEffect, useRef, useState } from 'react';

export type Outcome = 'busy' | 'over' | 'done' | 'refused';

/**
 * Follows the promise that `onPress` returned, or the app's own `busy` and `done`, and says what has happened:
 * `busy` and `over` around a wait, `done` or `refused` for how it went. `busy` by itself never says how it went.
 */
export function useOutcome(busy: boolean, done: boolean, onOutcome: (outcome: Outcome) => void) {
  const [pending, setPending] = useState(false);
  const mounted = useRef(true);
  const tell = useRef(onOutcome);
  useEffect(() => {
    tell.current = onOutcome;
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const waiting = busy || pending;
  useEffect(() => {
    if (!waiting) return;
    tell.current('busy');
    return () => tell.current('over');
  }, [waiting]);

  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current) tell.current('done');
    wasDone.current = done;
  }, [done]);

  const follow = (result: Promise<unknown>) => {
    setPending(true);
    const settle = (worked: boolean) => {
      if (!mounted.current) return;
      setPending(false);
      tell.current(worked ? 'done' : 'refused');
    };
    result.then(
      (answer) => settle(answer !== false),
      (error: unknown) => {
        settle(false);
        // Nobody has dealt with it yet, so it goes on to wherever the app reports its errors.
        throw error;
      },
    );
  };

  return { waiting, follow };
}
