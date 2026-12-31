import { useEffect, useRef, useState } from 'react';

import { faultIn } from './email';

/** Nothing when it worked, or what to tell the person when it didn't. A promise that fails counts as no connection. */
export type Answer = Promise<string | void>;

export type SignInWords = {
  empty: string;
  noAt: string;
  twoAts: string;
  noEnding: string;
  offline: string;
  slow: string;
  resent: string;
  done: string;
};

type Options = {
  sendCode: (email: string) => Answer;
  checkCode: (email: string, code: string) => Answer;
  onDone: () => void;
  /** Seconds before a new code can be asked for. */
  wait: number;
  words: SignInWords;
};

/** Everything that happens on the screen, without anything you can see. */
export function useSignIn({ sendCode, checkCode, onDone, wait, words }: Options) {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  /** What there is to say under the code. `loud` when the person has to act on it. */
  const [note, setNote] = useState({ text: '', loud: false });
  const [slow, setSlow] = useState(false);
  const [left, setLeft] = useState(0);
  /** Whoever goes back or types again no longer wants the answer that is still on its way. */
  const turn = useRef(0);
  const gone = useRef(false);

  useEffect(() => {
    gone.current = false;
    return () => void (gone.current = true);
  }, []);

  useEffect(() => {
    if (step !== 'code' || left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [step, left]);

  /** Runs `work`, admits it when it takes long, and says `stale` when nobody is waiting for it any more. */
  const ask = async (work: () => Answer): Promise<{ stale: boolean; refusal: string | null }> => {
    const mine = ++turn.current;
    setSlow(false);
    const late = setTimeout(() => mine === turn.current && setSlow(true), 4000);
    let refusal: string | null;
    try {
      refusal = (await work()) || null;
    } catch {
      refusal = words.offline;
    }
    clearTimeout(late);
    const stale = gone.current || mine !== turn.current;
    if (!stale) setSlow(false);
    return { stale, refusal };
  };

  const address = email.trim();
  const fault = faultIn(address);
  const complain = () => {
    const said = { empty: words.empty, 'no at': words.noAt, 'two ats': words.twoAts, 'no ending': words.noEnding };
    setError(fault && said[fault]);
  };

  return {
    step,
    email,
    address,
    valid: fault === null,
    error,
    code,
    left,
    hint: slow ? words.slow : undefined,
    note: slow ? { text: words.slow, loud: false } : note,

    typeEmail(text: string) {
      // The answer that is on its way is about the address as it was.
      turn.current++;
      setSlow(false);
      setEmail(text);
      setError(null);
    },
    /** Leaving the field empty is no mistake yet. */
    leaveEmail() {
      if (address) complain();
    },
    async submitEmail() {
      if (fault) {
        complain();
        return false;
      }
      setError(null);
      const { stale, refusal } = await ask(() => sendCode(address));
      if (stale) return false;
      if (refusal) {
        setError(refusal);
        return false;
      }
      // The button is seen to say yes before it breaks up.
      const mine = turn.current;
      setTimeout(() => {
        if (gone.current || mine !== turn.current) return;
        setCode('');
        setNote({ text: '', loud: false });
        setLeft(wait);
        setStep('code');
      }, 480);
      return true;
    },

    typeCode(next: string) {
      // The field empties itself after a refusal, and the reason has to outlive that.
      if (next) {
        turn.current++;
        setSlow(false);
        setNote({ text: '', loud: false });
      }
      setCode(next);
    },
    async submitCode(full: string) {
      const { stale, refusal } = await ask(() => checkCode(address, full));
      if (stale) return false;
      if (refusal) {
        setNote({ text: refusal, loud: true });
        return false;
      }
      setStep('done');
      setNote({ text: words.done, loud: true });
      // Long enough to see the keys become one.
      setTimeout(() => !gone.current && onDone(), 1500);
      return true;
    },
    async resend() {
      const { stale, refusal } = await ask(() => sendCode(address));
      if (stale) return false;
      setNote({ text: refusal ?? words.resent, loud: !!refusal });
      if (!refusal) setLeft(wait);
      return !refusal;
    },
    back() {
      turn.current++;
      setSlow(false);
      setCode('');
      setStep('email');
    },
  };
}
