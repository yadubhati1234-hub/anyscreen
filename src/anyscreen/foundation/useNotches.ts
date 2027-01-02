import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type AccessibilityActionEvent, Platform } from 'react-native';
import { cancelAnimation, useAnimatedReaction, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Feel, play } from './haptics';
import { clamp, decimalsOf, rubber, unresist } from './math';
import { fling } from './fling';
import { heardAs, steppedBy } from './heard';
import { spring } from './motion';
import { landing, stepCount, toIndex, toValue } from './notches';

export type NotchesProps = {
  value: number;
  /** Called on every step passed, including while it coasts. */
  onChange: (value: number) => void;
  /** Called once, when it has come to rest after being let go. */
  onSettle?: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** A stronger tick every this many steps. */
  majorEvery?: number;
  haptics?: boolean;
};

type Options = {
  /** How far past an end it can be pulled, in steps. */
  give: number;
  /** How long a throw carries on, in seconds. */
  carry?: number;
};

/** Steps from its place at which it counts as being there. */
const THERE = 1e-6;

const COAST = { ...spring(0.66, 0.9), energyThreshold: 1e-6 };

/** Milliseconds without a movement after which a finger counts as standing still. */
const STILL = 80;

/** Slow enough for this `carry` that a throw only ever loses speed. A quicker spring would pull it along. */
function coastFor(carry: number) {
  'worklet';
  return { ...spring(Math.max(0.66, 3.49 * carry), 0.9), energyThreshold: 1e-6 };
}

/**
 * The behaviour shared by everything that moves in steps: the ruler, the wheel and the dial.
 * It follows the finger, carries a throw, always lands on a step, pushes back at the ends, ticks
 * once per step, and tells a change the person made from one the app made.
 */
export function useNotches(
  { value, onChange, onSettle, min, max, step = 1, majorEvery = 10, haptics = true }: NotchesProps,
  { give, carry = 0.24 }: Options,
) {
  const count = stepCount(min, max, step);
  const [index, setIndex] = useState(() => toIndex(value, min, step, count));

  /** Where it is, in steps from `min`. Can be a fraction, and can be past an end. */
  const position = useSharedValue(index);
  const pulled = useSharedValue(0);
  /** When the finger last moved it, in milliseconds. */
  const moved = useSharedValue(0);
  const settled = useSharedValue(true);
  /** True from touch down until it rests, so only the person's own moves tick and report. */
  const byUser = useSharedValue(false);

  const reported = useRef(index);
  const latest = useRef({ onChange, onSettle, haptics, min, step, majorEvery });
  useEffect(() => {
    latest.current = { onChange, onSettle, haptics, min, step, majorEvery };
  });

  const feel = useCallback((f: Feel) => {
    if (latest.current.haptics) play(f);
  }, []);

  const passed = useCallback(
    (next: number, user: boolean) => {
      setIndex(next);
      if (!user || next === reported.current) return;
      const now = latest.current;
      reported.current = next;
      feel(next % now.majorEvery === 0 ? 'notch' : 'tick');
      now.onChange(toValue(next, now.min, now.step));
    },
    [feel],
  );

  const rested = useCallback(
    (step: number) => {
      // With reduced motion it is there at once, and the reaction below hasn't reported the step yet.
      passed(step, true);
      const now = latest.current;
      now.onSettle?.(toValue(step, now.min, now.step));
    },
    [passed],
  );

  useAnimatedReaction(
    () => clamp(Math.round(position.value), 0, count),
    (next, previous) => {
      if (previous !== null && next !== previous) scheduleOnRN(passed, next, byUser.value);
    },
    [count],
  );
  useAnimatedReaction(
    () => position.value < -0.01 || position.value > count + 0.01,
    (outside, was) => {
      if (outside && was === false && byUser.value) scheduleOnRN(feel, 'stop');
    },
    [count],
  );

  // Follow `value` when the app changes it, but not when it is our own change coming back. That has to be
  // told apart before the next step is reported, so not in `useEffect`, which runs a moment too late.
  const wanted = toIndex(value, min, step, count);
  useLayoutEffect(() => {
    if (wanted === reported.current) return;
    reported.current = wanted;
    byUser.value = false;
    position.value = withSpring(wanted, COAST);
  }, [wanted, byUser, position]);

  /** Call when a finger touches down. Stops a coast, as it would on the real thing. */
  const grab = () => {
    'worklet';
    cancelAnimation(position);
    byUser.value = true;
    settled.value = false;
    const inside = clamp(position.value, 0, count);
    pulled.value = inside + unresist(position.value - inside, give);
  };

  /** Moves it by `steps`, which can be a fraction. */
  const drag = (steps: number) => {
    'worklet';
    pulled.value += steps;
    moved.value = performance.now();
    position.value = rubber(pulled.value, 0, count, give);
  };

  /** Brings it to a step and says when it rests there, at once if it already does. */
  const land = (to: number, config: Parameters<typeof fling>[1]) => {
    'worklet';
    const rest = () => {
      'worklet';
      byUser.value = false;
      scheduleOnRN(rested, to);
    };
    if (config.velocity === 0 && Math.abs(position.value - to) < THERE) {
      position.value = to;
      rest();
      return;
    }
    position.value = fling(to, config, (finished) => {
      if (finished) rest();
    });
  };

  /** Lets go at `velocity`, in steps per second. Safe to call twice: the second call does nothing. */
  const release = (velocity: number) => {
    'worklet';
    if (settled.value) return;
    settled.value = true;
    // A finger that stopped before it let go isn't throwing, but browsers still report its last speed.
    const speed = performance.now() - moved.value > STILL ? 0 : velocity;
    const to = landing(position.value, speed, count, carry);
    land(to, { ...coastFor(carry), velocity: speed });
  };

  /** Sends it to a step from where it is, as the person's own move. For a tap on the scale. */
  const go = (step: number) => {
    'worklet';
    const to = clamp(Math.round(step), 0, count);
    byUser.value = true;
    settled.value = true;
    land(to, { ...COAST, velocity: 0 });
  };

  const nudge = (event: AccessibilityActionEvent) => {
    const next = clamp(reported.current + (event.nativeEvent.actionName === 'increment' ? 1 : -1), 0, count);
    if (next === reported.current) return;
    reported.current = next;
    byUser.value = false;
    position.value = withSpring(next, COAST);
    setIndex(next);
    onChange(toValue(next, min, step));
    onSettle?.(toValue(next, min, step));
  };

  const places = Math.max(decimalsOf(step), decimalsOf(min));
  return {
    position,
    count,
    /** The step it is on now, for text. */
    index,
    text: toValue(index, min, step).toFixed(places),
    grab,
    drag,
    release,
    go,
    nudge,
    /** Spread onto the view so VoiceOver and TalkBack can move it one step at a time. */
    adjustable: {
      accessible: true,
      accessibilityRole: 'adjustable',
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      // A browser's slider has to say where it stands, also when a text says it better.
      ...(Platform.OS === 'web' ? heardAs({ min, max: toValue(count, min, step), now: toValue(index, min, step) }) : null),
      ...steppedBy(nudge),
    } as const,
  };
}
