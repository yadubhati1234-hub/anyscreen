import { useRef, useState } from 'react';
import type { HostInstance } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Box, buzz, clamp, fling, project, spring, springs, useMeasure } from '../../foundation';
import { breakAt } from './liquid';

type Options = { enabled: boolean; haptics: boolean; ball: SharedValue<number>; grown: SharedValue<number>; onOff: () => void };

/** A badge in the hand: on its neck, torn off, brought back, let go. */
export function useTug({ enabled, haptics, ball, grown, onOff }: Options) {
  const measure = useMeasure();
  const still = useReducedMotion();
  const home = useRef<HostInstance>(null);
  /** Where home is on the screen, while the badge is drawn over the whole app. */
  const [aloft, setAloft] = useState<Box | null>(null);
  /** From the moment it is let go for good until the burst is over. */
  const [gone, setGone] = useState(false);

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0 });
  /** 1 while a hand has it: it gathers from a pill into a ball. */
  const held = useSharedValue(0);
  const loose = useSharedValue(false);
  /** 0 on its neck, 1 once both ends of the broken neck are drawn in. */
  const broken = useSharedValue(0);
  /** Where it was when the neck broke, for the ends to point at each other. */
  const tear = useSharedValue({ x: 0, y: 0 });
  /** 0 to 1, the burst. */
  const burst = useSharedValue(0);
  const drift = useSharedValue({ x: 0, y: 0 });
  /** Thrown away, or on its way home. Neither can change its mind. */
  const leaving = useSharedValue(false);

  const lift = () => measure(home, setAloft);
  const off = () => {
    setGone(true);
    onOff();
  };
  /** Back to nothing. The badge grows again if there is still something to count. */
  const reset = () => {
    setAloft(null);
    setGone(false);
    grown.value = 0;
    x.value = 0;
    y.value = 0;
    held.value = 0;
    broken.value = 0;
    burst.value = 0;
    loose.value = false;
    leaving.value = false;
  };

  const go = (flight: number) => {
    'worklet';
    leaving.value = true;
    const over = () => {
      'worklet';
      scheduleOnRN(reset);
    };
    burst.value = withDelay(flight, withTiming(1, { duration: still ? 1 : BURST, easing: Easing.linear }, over));
    if (haptics) buzz('confirm');
    scheduleOnRN(off);
  };

  useAnimatedReaction(
    () => Math.hypot(x.value, y.value),
    (apart) => {
      const far = breakAt(ball.value);
      if (!loose.value && apart > far && held.value > 0) {
        loose.value = true;
        tear.value = { x: x.value, y: y.value };
        broken.value = 0.001;
        broken.value = withSpring(1, RECOIL);
        if (haptics) buzz('notch');
      } else if (loose.value && !leaving.value && apart < far * REJOIN) {
        loose.value = false;
        broken.value = withSpring(0, springs.snap);
        if (haptics) buzz('tick');
      }
    },
    [haptics],
  );

  const pan = usePanGesture({
    enabled,
    // @ts-expect-error Missing from the types.
    touchAction: 'none',
    hitSlop: 13,
    minDistance: 3,
    onActivate: (e) => {
      if (leaving.value) return;
      cancelAnimation(x);
      cancelAnimation(y);
      // Caught on its way home, it stays where it is under the finger.
      from.value = { x: x.value - e.translationX, y: y.value - e.translationY };
      held.value = withSpring(1, springs.snap);
      if (haptics) buzz('grab');
      scheduleOnRN(lift);
    },
    onUpdate: (e) => {
      if (leaving.value) return;
      x.value = from.value.x + e.translationX;
      y.value = from.value.y + e.translationY;
    },
    onDeactivate: (e) => {
      if (leaving.value) return;
      const coast = { x: clamp(project(e.velocityX, 0.99), -90, 90), y: clamp(project(e.velocityY, 0.99), -90, 90) };
      const heading = Math.hypot(x.value + coast.x, y.value + coast.y);
      if (e.canceled || (!loose.value && heading < breakAt(ball.value))) {
        x.value = fling(0, { ...HOME, velocity: e.velocityX });
        y.value = fling(0, { ...HOME, velocity: e.velocityY });
        // It is a ball until it has stopped swinging.
        held.value = withDelay(180, withSpring(0, springs.snap, (done) => {
          if (done) scheduleOnRN(setAloft, null);
        }));
        return;
      }
      // Flicked away, it flies on by itself until the neck breaks, and bursts in the air.
      const flight = loose.value ? 0 : 150;
      if (flight) {
        x.value = withTiming(x.value + coast.x, { duration: flight, easing: Easing.linear });
        y.value = withTiming(y.value + coast.y, { duration: flight, easing: Easing.linear });
      }
      drift.value = { x: coast.x * 0.5, y: coast.y * 0.5 };
      go(flight);
    },
  });

  /** The same without a hand. */
  const pop = () => {
    if (leaving.value) return;
    lift();
    drift.value = { x: 0, y: 0 };
    go(0);
  };

  return { pan, home, aloft, gone, pop, x, y, held, loose, broken, tear, burst, drift };
}

export type Tug = ReturnType<typeof useTug>;

/** Milliseconds from ball to nothing. */
const BURST = 420;
/** Brought back this near, as a share of the way to the break, it takes hold again. */
const REJOIN = 0.42;
/** A small liquid ball on a short neck: it swings past home twice. */
const HOME = spring(0.3, 0.42);
/** The two ends of the neck snap in. */
const RECOIL = spring(0.22, 0.9);
