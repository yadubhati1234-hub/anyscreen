import { cloneElement, type ReactElement, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, type FlatListProps, Platform, Pressable, type ScrollViewProps, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { buzz, clamp, fling, spring, springs, useTheme } from '../../foundation';
import { Drop, useDrop } from './Drop';
import { BALL, BREAK, reachOf } from './hanging';
import { ArrivalContext } from './PullDropRow';
import type { SeaLink } from './Sea';
import { BOUNCES, type HeaderOverList, type ListProps, usePull } from './usePull';

type List = ReactElement<ScrollViewProps | FlatListProps<never>>;

export type PullDropProps = {
  /** Fetches what is new. The ball waits until the promise is done. */
  onRefresh: () => Promise<unknown> | void;
  /** The drop has landed, and the new rows are coming in. Change what else is new on the screen here, so that it all arrives at once. */
  onLand?: () => void;
  /** Set this if something else knows when it is done, or can start it. Otherwise the promise decides. */
  refreshing?: boolean;
  /** What a screen reader calls the action. */
  label?: string;
  /** Announced when it is done. */
  doneLabel?: string;
  /** The colour of the liquid. Give it the colour of whatever it hangs from. */
  tone?: string;
  /** What `useSea` gave you, if there is a `Sea` above the list. The water then does the drawing, in its own colour. */
  sea?: SeaLink;
  /** What `useHeader` gave you, if a `Header` lies over the list. It gets its `scroll` from here, so don't spread that as well. */
  header?: HeaderOverList;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
  /** A `ScrollView` or `FlatList` from `react-native`, or a function that gets the props to spread on one. */
  children: List | ((list: ListProps) => ReactNode);
};

/**
 * Pull to refresh with a drop of liquid. It is drawn out of the edge above the list, breaks off when the pull is
 * far enough, hangs in the gap while it waits, and runs out into the line above the first row. Under a `Sea` it comes up out of the water instead, and falls back in.
 */
export function PullDrop({
  onRefresh,
  onLand,
  refreshing,
  label = 'Refresh',
  doneLabel = 'Updated',
  tone,
  sea,
  header,
  haptics = true,
  style,
  children,
}: PullDropProps) {
  const theme = useTheme();
  const own = useSharedValue(0);
  // Where the list doesn't bounce by itself, the gap is exactly what the header has to follow, so they share the number.
  const gap = sea?.gap ?? (header && !BOUNCES ? header.pulled : own);
  const busy = useSharedValue(false);
  const held = useSharedValue(false);
  const sideways = useSharedValue(0);
  const ownDrop = useDrop(gap);
  const drop = sea?.drop ?? ownDrop;
  const ring = sea?.ring;
  const { phase } = drop;
  /** Goes up by one each time the ball lands. New rows open with it. */
  const arrivals = useSharedValue(0);
  const count = useRef(0);
  /** From the start of a refresh until the ball has landed. */
  const waiting = useRef(false);
  const done = useRef(false);
  const arrival = useMemo(() => ({ arrivals, count, waiting }), [arrivals]);

  const latest = useRef({ onRefresh, onLand, refreshing });
  useEffect(() => {
    latest.current = { onRefresh, onLand, refreshing };
  });

  const finish = () => {
    if (!waiting.current || done.current) return;
    done.current = true;
    scheduleOnUI(land, count.current + 1);
    AccessibilityInfo.announceForAccessibility(doneLabel);
  };
  const landed = () => {
    waiting.current = false;
    done.current = false;
    count.current += 1;
    latest.current.onLand?.();
  };
  const start = async () => {
    if (waiting.current) return;
    waiting.current = true;
    const least = new Promise((done) => setTimeout(done, LEAST));
    try {
      await Promise.all([latest.current.onRefresh(), least]);
    } finally {
      if (latest.current.refreshing !== true) finish();
    }
  };
  const hold = () => {
    'worklet';
    busy.value = true;
    if (phase.value !== 'loose') drop.breakOff(false);
    phase.value = 'waiting';
    gap.value = withSpring(HOLD, springs.settle);
    drop.wait();
  };

  const land = (nth: number) => {
    'worklet';
    phase.value = 'landing';
    drop.fall(() => {
      'worklet';
      scheduleOnRN(landed);
      if (haptics) buzz('land');
      if (ring) {
        ring.value = 0;
        ring.value = withTiming(3, { duration: 3000, easing: Easing.linear });
      }
      arrivals.value = withSpring(nth, springs.sheet);
      // The rows give a little under the ball before they come up.
      gap.value = fling(0, { ...CLOSE, velocity: 150 }, (finished) => {
        if (!finished) return;
        phase.value = 'attached';
        busy.value = false;
      });
    }, ring ? DIVE : undefined);
  };

  useEffect(() => {
    if (refreshing && !waiting.current) {
      waiting.current = true;
      scheduleOnUI(hold);
    } else if (refreshing === false) finish();
  }, [refreshing]);

  const { list, pan, native, bounce } = usePull({ gap, busy, held, sideways, header, finger: sea?.finger });
  useAnimatedReaction(
    () => held.value,
    (is, was) => {
      if (is || !was || busy.value) return;
      if (phase.value === 'loose') {
        hold();
        drop.sway.value = fling(0, { ...SWING, velocity: clamp(sideways.value / 4, -220, 220) });
        scheduleOnRN(start);
      } else if (Platform.OS !== 'ios') {
        gap.value = withSpring(0, { ...springs.settle, overshootClamping: true });
      }
    },
  );
  useAnimatedReaction(
    () => gap.value,
    (now) => {
      if (busy.value) return;
      const reach = reachOf(now);
      if (phase.value === 'attached' && reach >= BREAK && held.value) {
        drop.breakOff(true);
        if (haptics) buzz('grab');
      } else if (phase.value === 'loose' && reach <= BALL * 2) {
        drop.touchAgain();
        if (haptics) buzz('notch');
      }
    },
  );

  const down = useDerivedValue(() => Math.max(0, gap.value - bounce.value));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: down.value }] }));
  // Water shows in the gap, but not through the list.
  const page = useAnimatedStyle(() => ({ transform: [{ translateY: gap.value }] }));
  const pulled = BOUNCES ? header?.pulled : undefined;
  useAnimatedReaction(
    () => down.value,
    (now) => {
      if (pulled) pulled.value = now;
    },
    [pulled],
  );

  let body: ReactNode;
  if (typeof children === 'function') body = children(list);
  else {
    const { style: its, contentContainerStyle } = children.props;
    body = cloneElement(children as ReactElement<Record<string, unknown>>, {
      ...list,
      style: [its, list.style],
      contentContainerStyle: [contentContainerStyle, list.contentContainerStyle],
    });
  }

  return (
    <View style={[styles.root, style]}>
      <GestureDetector gesture={pan}>
        <View style={styles.clip}>
          {sea ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.ground }, page]} /> : null}
          <Animated.View style={[styles.fill, moved]}>
            <ArrivalContext.Provider value={arrival}>
              {Platform.OS === 'web' ? body : <GestureDetector gesture={native}>{body}</GestureDetector>}
            </ArrivalContext.Provider>
          </Animated.View>
        </View>
      </GestureDetector>
      {sea ? null : (
        <View pointerEvents="none" style={[styles.hangs, { top: header?.heights?.edge ?? 0 }]}>
          <Drop drop={drop} gap={gap} tone={tone ?? theme.gloss} />
        </View>
      )}
      {/* For screen readers and keyboards. There is nothing to see, the list itself is what a hand uses. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          if (waiting.current) return;
          scheduleOnUI(hold);
          start();
        }}
        style={styles.action}
      />
    </View>
  );
}

/** How far the list stays down while the ball waits: the ball, and as much air above it as below. */
const HOLD = 86;
/** Shorter than this and the ball would be gone before it was seen. */
const LEAST = 900;
/** Milliseconds for the drop to fall from where it waits, about 45 points up, to under the surface. */
const DIVE = 190;
/** Slower than a sheet, so that the ball has time to run out while the rows come up under it. */
const CLOSE = spring(0.5, 0.92);
/** A ball on a thread that is no longer there. It swings about three times. */
const SWING = spring(0.8, 0.22);

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  clip: { flex: 1, overflow: 'hidden' },
  hangs: { position: 'absolute', left: 0, right: 0 },
  action: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
});
