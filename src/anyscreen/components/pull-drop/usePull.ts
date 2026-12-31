import { type Ref, useState } from 'react';
import { type HostInstance, type LayoutChangeEvent, Platform } from 'react-native';
import { useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import {
  type AnimatedRef,
  cancelAnimation,
  scrollTo,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useScrollOffset,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { resist, springs, unresist } from '../../foundation';

/** What the list has to be given. In the render prop form you spread it yourself. */
export type ListProps = {
  ref: Ref<never>;
  scrollEventThrottle: number;
  overScrollMode: 'never';
  style?: object;
  /** These come from the `header`, if there is one. If you set your own, put these last. */
  contentContainerStyle?: object;
  onLayout?: (e: LayoutChangeEvent) => void;
  onContentSizeChange?: (width: number, height: number) => void;
};

/** What a `Header` and this have to know of each other when they share a list. `useHeader` gives you one. */
export type HeaderOverList = {
  scroll: { ref: never; style: object; contentContainerStyle: object };
  y: SharedValue<number>;
  pulled: SharedValue<number>;
  heights: { edge: number } | null;
};

type Pull = {
  /** How far the list is from the edge, for the eye. */
  gap: SharedValue<number>;
  /** The hand can't move the list while the ball is in the gap. */
  busy: SharedValue<boolean>;
  held: SharedValue<boolean>;
  /** How fast the finger was going sideways when it left. */
  sideways: SharedValue<number>;
  header?: HeaderOverList;
  /** Is told where the finger is across the screen. */
  finger?: SharedValue<number>;
};

/**
 * Turns pulling at the top of a list into one number, `gap`.
 *
 * iOS lets a list be pulled past its top, so there the system does the pulling and we read how far it has gone. Android
 * and browsers stop dead at the top. There a pan that runs beside the scrolling takes over from the point where the
 * list has nothing left to give, and moves the whole list.
 */
export function usePull({ gap, busy, held, sideways, header, finger }: Pull) {
  // A list has one ref. Under a header that is the header's, which already follows the scrolling.
  const own: AnimatedRef = useAnimatedRef<HostInstance>();
  const ownOffset = useScrollOffset(header ? null : own);
  const scroller = header ? (header.scroll.ref as AnimatedRef) : own;
  const offset = header ? header.y : ownOffset;
  const pulled = useSharedValue(0);
  const last = useSharedValue(0);
  /** The part of `gap` that the system is showing by itself, as its bounce. The list is moved by the rest. */
  const bounce = useSharedValue(0);
  const [atTop, setAtTop] = useState(true);

  useAnimatedReaction(
    () => Math.max(0, -offset.value),
    (over) => {
      if (!BOUNCES) return;
      if (!busy.value) gap.value = over;
      // While it is busy, only what is left of the pull that made it so is counted. A new pull stretches it further.
      bounce.value = busy.value ? Math.min(bounce.value, over) : over;
    },
  );
  useAnimatedReaction(
    () => offset.value < 1,
    (top, before) => {
      if (Platform.OS === 'web' && before !== null && top !== before) scheduleOnRN(setAtTop, top);
    },
  );

  const native = useNativeGesture({ disallowInterruption: true, shouldCancelWhenOutside: false });
  const pan = usePanGesture({
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    simultaneousWith: native,
    activeOffsetY: [-4, 4],
    failOffsetX: [-14, 14],
    onBegin: (e) => {
      held.value = true;
      last.value = e.absoluteY;
      sideways.value = 0;
      if (finger && !busy.value) finger.value = gap.value > 1 ? withSpring(e.absoluteX, springs.settle) : e.absoluteX;
      if (BOUNCES || busy.value) return;
      cancelAnimation(gap);
      pulled.value = unresist(gap.value, LIMIT) * EASY;
    },
    onUpdate: (e) => {
      const by = e.absoluteY - last.value;
      last.value = e.absoluteY;
      if (finger && !busy.value) finger.value = e.absoluteX;
      if (BOUNCES || busy.value || offset.value > 0.5) return;
      if (pulled.value === 0 && by <= 0) return;
      pulled.value = Math.max(0, pulled.value + by);
      gap.value = resist(pulled.value / EASY, LIMIT);
      // Android has moved the list as well on the way back up.
      if (Platform.OS === 'android') scrollTo(scroller, 0, 0, false);
    },
    onDeactivate: (e) => {
      sideways.value = e.velocityX;
    },
    onFinalize: () => {
      held.value = false;
    },
  });

  const list: ListProps = {
    ...header?.scroll,
    ref: scroller as unknown as Ref<never>,
    scrollEventThrottle: 1,
    overScrollMode: 'never',
    // A browser decides at the first touch who gets the finger. At the top it may only have the ones going up.
    style: {
      ...header?.scroll.style,
      ...(Platform.OS === 'web' && { touchAction: atTop ? 'pan-down' : 'pan-y', overscrollBehavior: 'none' }),
    },
  };
  return { list, pan, native, bounce };
}

/** Whether the system itself pulls a list past its top. */
export const BOUNCES = Platform.OS === 'ios';
/** The list never comes further down than this, however far the finger goes. */
const LIMIT = 300;
/** Undoes the first step of `resist`, so that the list starts out moving with the finger, point for point. */
const EASY = 0.55;
