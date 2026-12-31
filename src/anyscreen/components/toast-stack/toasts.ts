import type { ReactElement } from 'react';
import type { ImageSourcePropType } from 'react-native';

import type { IconName } from '../../foundation';

export type Toast = {
  text: string;
  /** Said after `text` in grey, on the same line if there is room. */
  detail?: string;
  /** The name of an icon, or your own in `theme.onGloss`, about 20 points. */
  icon?: IconName | ReactElement;
  /** Says how it went before a word is read: a tick, a warning sign, or a wheel that turns while something is going on. */
  tone?: 'good' | 'bad' | 'busy';
  /** What it is about: the photo that was archived, the person who wrote. Takes the place of the icon. */
  picture?: ImageSourcePropType;
  /** 0 to 1. Draws a bar along the bottom edge, for something that takes a while. */
  progress?: number;
  /** The toast leaves when it is pressed. */
  action?: { label: string; onPress: () => void; /** It stays, because pressing starts something that it goes on telling about. */ keep?: boolean };
  /** Milliseconds it stays, or `Infinity`. 4 seconds unless you say, 6 with an action, and until the end while it is `busy`. */
  duration?: number;
};

/** `gone` ones are on their way out and no longer count. `edition` goes up with every change. */
export type Entry = Toast & { id: number; edition: number; gone: boolean };

/** Everything that is on screen, oldest first. One for the whole app, so that a toast can be shown from anywhere. */
export class Toasts {
  private listeners = new Set<() => void>();
  private last = 0;
  list: readonly Entry[] = [];

  private set(list: Entry[]) {
    this.list = list;
    this.listeners.forEach((l) => l());
  }

  /** Returns the id that `update` and `dismiss` take. */
  show = (toast: Toast) => {
    const id = ++this.last;
    this.set([...this.list, { ...toast, id, edition: 0, gone: false }]);
    return id;
  };

  /** Changes a toast where it is and starts its time again. Returns whether it was still there. */
  update = (id: number, change: Partial<Toast>) => {
    const there = this.list.some((e) => e.id === id && !e.gone);
    if (there) this.set(this.list.map((e) => (e.id === id ? { ...e, ...change, edition: e.edition + 1 } : e)));
    return there;
  };

  dismiss = (id: number) => {
    if (this.list.some((e) => e.id === id && !e.gone)) this.set(this.list.map((e) => (e.id === id ? { ...e, gone: true } : e)));
  };

  /** Called by the stack once a dismissed toast is out of sight. */
  remove = (id: number) => this.set(this.list.filter((e) => e.id !== id));

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  read = () => this.list;
}

export const toasts = new Toasts();

const { show, update, dismiss } = toasts;
/** One toast from the start of something to its end. When it fails, "Try again" starts it once more in the same toast. */
async function follow<T>(run: (report: (progress: number) => void) => Promise<T>, say: { busy: Toast; done: (result: T) => Toast; failed: Toast; again?: string }) {
  let id = 0;
  const tell = (toast: Toast) => {
    // Everything the last one had goes, so that a bar or a button doesn't stay behind.
    const next = { ...EMPTY, ...toast };
    if (!id || !update(id, next)) id = show(next);
  };
  const go = async () => {
    tell({ tone: 'busy', ...say.busy });
    try {
      const result = await run((progress) => void update(id, { progress }));
      tell({ tone: 'good', ...say.done(result) });
    } catch {
      tell({ tone: 'bad', duration: 10_000, ...say.failed, action: { label: say.again ?? 'Try again', keep: true, onPress: () => void go() } });
    }
  };
  await go();
}
const EMPTY = { detail: undefined, icon: undefined, picture: undefined, progress: undefined, action: undefined, duration: undefined };

const api = { show, update, dismiss, follow };

/** Shows, changes and takes away toasts. The same four functions every time, so they are safe to depend on. */
export const useToasts = () => api;
