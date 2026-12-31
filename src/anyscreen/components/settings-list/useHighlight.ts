import { createContext, type RefObject, useEffect, useMemo, useRef } from 'react';
import { type HostInstance, Platform } from 'react-native';
import { type SharedValue, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { buzz, spring } from '../../foundation';
import { type Spot, spotAt } from './spots';

type Entry = { view: RefObject<HostInstance | null>; press?: () => void };

// Above the worklets, which take a copy of them as the file is read.
const AHEAD = spring(0.2, 1);
const BEHIND = spring(0.34, 0.95);
/** How strong it is under a mouse that hasn't pressed. */
const NEAR = 0.55;

/** What the finger and the shape share. */
type Track = {
  top: SharedValue<number>;
  bottom: SharedValue<number>;
  /** 0 to 1. */
  seen: SharedValue<number>;
  /** Every row, as it was when the finger came down. */
  spots: SharedValue<Spot[]>;
  /** The row it is on. */
  on: SharedValue<string | null>;
};

export type Highlight = {
  track: Track;
  haptics: boolean;
  add: (id: string, entry: Entry) => () => void;
  /** A mouse is over a row, or over none. */
  over: (id: string | null) => void;
  /** A finger came down on a row. */
  down: (id: string) => void;
  /** It left again without having been held. */
  up: () => void;
  /** The list takes the finger over from the row it started on. */
  hold: () => void;
  taken: () => boolean;
  /** The held finger left, over this row or over none. */
  release: (id: string | null) => void;
};

export const HighlightContext = createContext<Highlight | null>(null);

/** The one highlight of a list: which row it is on, and how it gets to the next. */
export function useHighlight(list: RefObject<HostInstance | null>, haptics: boolean): Highlight {
  const top = useSharedValue(0);
  const bottom = useSharedValue(0);
  const seen = useSharedValue(0);
  const spots = useSharedValue<Spot[]>([]);
  const on = useSharedValue<string | null>(null);
  const rows = useRef(new Map<string, Entry>());
  const held = useRef(false);
  const near = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // A browser would scroll the page away from under a finger that is sliding over the rows.
    const stay = (e: TouchEvent) => {
      if (held.current) e.preventDefault();
    };
    document.addEventListener('touchmove', stay, { passive: false });
    return () => document.removeEventListener('touchmove', stay);
  }, []);

  return useMemo(() => {
    const track = { top, bottom, seen, spots, on };
    const measured = (id: string, found: Spot[], strength: number) => {
      found.sort((a, b) => a.top - b.top);
      spots.value = found;
      const spot = found.find((one) => one.id === id);
      if (spot) aim(track, spot, strength);
    };
    /** Measures the rows, and then goes to this one. */
    const find = (id: string, strength: number) => {
      const page = list.current;
      const there = [...rows.current].filter(([, { view }]) => view.current);
      if (!page) return;
      const found: Spot[] = [];
      for (const [one, { view, press }] of there) {
        view.current?.measureLayout(page, (_x, y, _width, height) => {
          found.push({ id: one, top: y, bottom: y + height, live: !!press });
          if (found.length === there.length) measured(id, found, strength);
        });
      }
    };
    return {
      track,
      haptics,
      add: (id, entry) => {
        rows.current.set(id, entry);
        return () => void rows.current.delete(id);
      },
      over: (id) => {
        if (held.current) return;
        near.current = id;
        if (id === null) fade(track);
        else find(id, NEAR);
      },
      down: (id) => {
        held.current = false;
        find(id, 1);
      },
      up: () => {
        if (held.current) return;
        // With a mouse still on the row, it only goes back to what it was before the press.
        if (near.current) find(near.current, NEAR);
        else fade(track);
      },
      hold: () => {
        held.current = true;
      },
      taken: () => held.current,
      release: (id) => {
        if (id !== null) rows.current.get(id)?.press?.();
        // A browser still reports the press itself after this, and it mustn't count twice.
        setTimeout(() => {
          held.current = false;
        });
      },
    };
  }, [list, haptics, top, bottom, seen, spots, on]);
}

function aim({ top, bottom, seen, on }: Track, spot: Spot, strength = 1) {
  'worklet';
  on.value = spot.id;
  if (seen.value < 0.05) {
    top.value = spot.top;
    bottom.value = spot.bottom;
  } else {
    // The edge in front arrives first, so the shape is longer on the way than it is at either end.
    const down = spot.top > top.value;
    top.value = withSpring(spot.top, down ? BEHIND : AHEAD);
    bottom.value = withSpring(spot.bottom, down ? AHEAD : BEHIND);
  }
  seen.value = withTiming(strength, { duration: strength < 1 ? 140 : 50 });
}

function fade({ seen, on }: Track) {
  'worklet';
  on.value = null;
  // A quick tap has to be seen as well.
  seen.value = withDelay(70, withTiming(0, { duration: 280 }));
}

/** A held finger is at `y`, from the top of the row it started on. */
export function follow(track: Track, from: string, y: number, haptics: boolean) {
  'worklet';
  const start = track.spots.value.find((one) => one.id === from);
  if (!start) return;
  const spot = spotAt(track.spots.value, start.top + y);
  if (spot?.id === track.on.value) return;
  if (spot) {
    if (haptics) buzz('tick');
    aim(track, spot);
  } else if (track.on.value !== null) {
    track.on.value = null;
    track.seen.value = withTiming(0, { duration: 160 });
  }
}

/** A held finger left the screen. The row it was on, if it was on one. */
export function letGo(track: Track) {
  'worklet';
  const id = track.on.value;
  fade(track);
  return id;
}
