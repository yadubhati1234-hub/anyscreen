import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type AccessibilityActionEvent, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, fling, heardAs, isDark, ltr, mix, mouse, play, springs, steppedBy, tabular, toIndex, toValue, type, useHover, useTheme, useTones } from '../../foundation';
import { Bars, type End } from './Bars';
import { apart, type Grip, gripAt, heldAt, landed, moved } from './range';

export type RangeSliderProps = {
  /** What is narrowed down: "Rent". */
  label: string;
  from: number;
  to: number;
  /** Called for every step either end passes. */
  onChange: (from: number, to: number) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (from: number, to: number) => void;
  min: number;
  max: number;
  step?: number;
  /** The least there may be between the ends. One step unless you say. */
  minSpan?: number;
  /** How much there is in each of any number of equal parts from `min` to `max`. A bar is drawn for each. */
  counts?: readonly number[];
  /** How both ends are read out: "Lowest rent", "Highest rent". */
  fromLabel?: string;
  toLabel?: string;
  /** How a value is written and read out. */
  format?: (value: number) => string;
  /** Without the values under the line, for a screen that writes them itself. */
  bare?: boolean;
  haptics?: boolean;
  /** Give it a height here, or let it fill what it is in. */
  style?: StyleProp<ViewStyle>;
};

/** Two knobs round the part you want, under a picture of how much there is of everything. */
export function RangeSlider({
  label,
  from,
  to,
  onChange,
  onSettle,
  min,
  max,
  step = 1,
  minSpan = step,
  counts,
  fromLabel = `${label}, lowest`,
  toLabel = `${label}, highest`,
  format = String,
  bare = false,
  haptics = true,
  style,
}: RangeSliderProps) {
  const theme = useTheme();
  const { grey } = useTones();
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const count = Math.max(1, Math.round((max - min) / step));
  const least = Math.max(1, Math.ceil(minSpan / step - 1e-6));
  const each = Math.max(width, 1) / count;
  const limits = { count, least, give: GIVE / each };

  const wanted = { from: toIndex(from, min, step, count), to: toIndex(to, min, step, count) };
  /** Both ends in steps from `min`, between two steps while they move. */
  const a = useSharedValue(wanted.from);
  const b = useSharedValue(wanted.to);
  /** True once a finger has moved it, so that only the person's own changes tick and report. */
  const byUser = useSharedValue(false);

  const told = useRef(wanted);
  const latest = useRef({ onChange, onSettle, haptics });
  useEffect(() => {
    latest.current = { onChange, onSettle, haptics };
  });
  useLayoutEffect(() => {
    if (told.current.from === wanted.from && told.current.to === wanted.to) return;
    told.current = { from: wanted.from, to: wanted.to };
    byUser.value = false;
    a.value = withSpring(wanted.from, springs.sheet);
    b.value = withSpring(wanted.to, springs.sheet);
  }, [wanted.from, wanted.to, a, b, byUser]);

  const passed = useCallback(
    (start: number, end: number) => {
      const was = told.current;
      if (was.from === start && was.to === end) return;
      told.current = { from: start, to: end };
      if (latest.current.haptics) {
        const stop = (start === 0 && was.from > 0) || (end === count && was.to < count);
        const met = end - start === least && was.to - was.from > least;
        play(stop ? 'stop' : met ? 'notch' : 'tick');
      }
      latest.current.onChange(toValue(start, min, step), toValue(end, min, step));
    },
    [count, least, min, step],
  );
  const rested = useCallback(
    (start: number, end: number) => {
      // With reduced motion it is there at once, and nothing has been passed on the way.
      passed(start, end);
      latest.current.onSettle?.(toValue(start, min, step), toValue(end, min, step));
    },
    [passed, min, step],
  );
  useAnimatedReaction(
    () => ({ from: clamp(Math.round(a.value), 0, count), to: clamp(Math.round(b.value), 0, count) }),
    (next, was) => {
      if (was && byUser.value && (next.from !== was.from || next.to !== was.to)) scheduleOnRN(passed, next.from, next.to);
    },
    [count, passed],
  );

  const grip = useSharedValue<Grip>('both');
  const down = useSharedValue(false);
  const finger = useSharedValue(0);
  const last = useSharedValue(0);
  const movedAt = useSharedValue(0);
  const start = useEnd(a, each);
  const end = useEnd(b, each);

  const pushing = useSharedValue(false);
  /** The knobs that grow: those in the hand, and one that is pushed along. */
  const hold = (one: boolean, other: boolean) => {
    'worklet';
    start.held.value = withSpring(one ? 1 : 0, springs.snap);
    end.held.value = withSpring(other ? 1 : 0, springs.snap);
  };
  /** Safe to call twice: the second call does nothing. */
  const release = (velocity: number) => {
    'worklet';
    if (!down.value) return;
    down.value = false;
    hold(false, false);
    // A finger that stopped before it let go isn't throwing, but browsers still report its last speed.
    const speed = performance.now() - movedAt.value > 80 ? 0 : velocity;
    const goal = landed(grip.value, speed * CARRY, { from: a.value, to: b.value }, limits);
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(rested, goal.from, goal.to);
    };
    const [one, other] = grip.value === 'to' ? [b, a] : [a, b];
    one.value = fling(grip.value === 'to' ? goal.to : goal.from, { ...LAND, velocity: speed }, done);
    other.value = fling(grip.value === 'to' ? goal.from : goal.to, { ...LAND, velocity: grip.value === 'both' ? speed : 0 });
  };
  const pan = usePanGesture({
    activeOffsetX: mouse ? [-1, 1] : [-4, 4],
    failOffsetY: [-12, 12],
    // Lets a browser scroll the page from here.
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    onBegin: (e) => {
      cancelAnimation(a);
      cancelAnimation(b);
      down.value = true;
      byUser.value = true;
      grip.value = gripAt(e.x / each, { from: a.value, to: b.value }, REACH / each);
      finger.value = heldAt(grip.value, { from: a.value, to: b.value }, limits);
      pushing.value = false;
      // Not at once: the finger may only be on its way to scroll the page.
      start.held.value = withDelay(70, withSpring(grip.value === 'to' ? 0 : 1, springs.snap));
      end.held.value = withDelay(70, withSpring(grip.value === 'from' ? 0 : 1, springs.snap));
    },
    onActivate: (e) => {
      last.value = e.translationX;
      hold(grip.value !== 'to', grip.value !== 'from');
    },
    onUpdate: (e) => {
      finger.value += (e.translationX - last.value) / each;
      last.value = e.translationX;
      movedAt.value = performance.now();
      const next = moved(grip.value, finger.value, { from: a.value, to: b.value }, limits);
      const pushes = grip.value !== 'both' && (grip.value === 'from' ? next.to > b.value : next.from < a.value);
      if (pushes && !pushing.value) hold(true, true);
      if (!pushes && pushing.value && next.to - next.from > least + 0.5) hold(grip.value === 'from', grip.value === 'to');
      pushing.value = pushes || (pushing.value && next.to - next.from <= least + 0.5);
      a.value = next.from;
      b.value = next.to;
    },
    onDeactivate: (e) => release(e.canceled ? 0 : e.velocityX / each),
    onFinalize: () => release(0),
  });

  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error As above.
    touchAction: 'pan-y',
    onActivate: (e) => {
      const to = e.x / each;
      const which = Math.abs(to - a.value) < Math.abs(to - b.value) ? 'from' : 'to';
      const now = which === 'from' ? a.value : b.value;
      // On a knob itself there is nowhere to go.
      if (Math.abs(to - now) * each < KNOB / 2) return;
      const goal = landed(which, 0, moved(which, clamp(to, 0, count), { from: a.value, to: b.value }, limits), limits);
      byUser.value = true;
      const done = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(rested, goal.from, goal.to);
      };
      a.value = fling(goal.from, { ...LAND, velocity: 0 }, which === 'from' ? done : undefined);
      b.value = fling(goal.to, { ...LAND, velocity: 0 }, which === 'to' ? done : undefined);
    },
  });
  const hands = useExclusiveGestures(pan, tap);

  const nudge = (which: 'from' | 'to', event: AccessibilityActionEvent) => {
    const by = event.nativeEvent.actionName === 'increment' ? 1 : -1;
    const next = moved(which, clamp(told.current[which] + by, which === 'from' ? 0 : least, which === 'from' ? count - least : count), told.current, limits);
    byUser.value = false;
    a.value = withSpring(next.from, springs.sheet);
    b.value = withSpring(next.to, springs.sheet);
    rested(next.from, next.to);
  };

  const chosen = useAnimatedStyle(
    () => ({ transform: [{ translateX: start.x.value }, { scaleX: Math.max(0, end.x.value - start.x.value) / Math.max(1, width) }] }),
    [width],
  );
  // Only new numbers draw the bars again, not every new array.
  const shape = counts?.join();
  const amounts = useMemo(() => counts, [shape]);

  // On a black page black can't fill anything, so there it is white.
  const strong = theme.dark && isDark(theme.gloss) ? theme.slab : theme.gloss;
  const pale = theme.dark ? theme.press : grey(0.88);
  const tall = Math.max(0, height - (bare ? 0 : FOOT));
  return (
    <GestureDetector gesture={hands}>
      <View
        role="group"
        accessibilityLabel={label}
        onLayout={(e) => setBox(e.nativeEvent.layout)}
        style={[styles.root, { height: (counts ? 200 : 44) + (bare ? 0 : FOOT) }, ltr, style]}
      >
        {width ? (
          <>
            <View style={{ height: tall }}>
              {amounts ? <Bars counts={amounts} width={width} height={tall - KNOB / 2 - TRACK / 2} from={start} to={end} strong={strong} pale={pale} /> : null}
              <View style={[styles.line, { backgroundColor: pale }]} />
              <Animated.View style={[styles.line, styles.chosen, { width, backgroundColor: strong }, chosen]} />
              <Knob height={tall} end={start} label={fromLabel} text={format(from)} onStep={(e) => nudge('from', e)} />
              <Knob height={tall} end={end} label={toLabel} text={format(to)} onStep={(e) => nudge('to', e)} />
            </View>
            {bare ? null : <Readings from={start} to={end} texts={[format(from), format(to)]} width={width} />}
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

function useEnd(at: { value: number }, each: number): End {
  const x = useDerivedValue(() => at.value * each, [each]);
  const held = useSharedValue(0);
  return useMemo(() => ({ x, held }), [x, held]);
}

type KnobProps = {
  end: End;
  height: number;
  label: string;
  text: string;
  onStep: (event: AccessibilityActionEvent) => void;
};

function Knob({ end, height, label, text, onStep }: KnobProps) {
  const { over, hover } = useHover();
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: end.x.value - KNOB / 2 }, { scale: mix(1 + 0.08 * over.value, 1.14, end.held.value) }] }));
  return (
    <Animated.View
      {...hover}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      {...heardAs({ text })}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      {...steppedBy(onStep)}
      style={[styles.knob, { top: height - KNOB }, place]}
    />
  );
}

/** Each value under its end. Close together, they push each other aside. */
function Readings({ from, to, texts, width }: { from: End; to: End; texts: [string, string]; width: number }) {
  const theme = useTheme();
  const [widths, setWidths] = useState([0, 0]);
  const places = useDerivedValue(() => apart(from.x.value, to.x.value, widths[0], widths[1], width, 12), [widths, width]);
  const left = useAnimatedStyle(() => ({ opacity: widths[0] && widths[1] ? 1 : 0, transform: [{ translateX: places.value[0] }] }), [widths]);
  const right = useAnimatedStyle(() => ({ opacity: widths[0] && widths[1] ? 1 : 0, transform: [{ translateX: places.value[1] }] }), [widths]);
  return (
    <View aria-hidden style={{ height: FOOT }}>
      {[left, right].map((place, i) => (
        <Animated.View key={i} onLayout={({ nativeEvent }) => setWidths((w) => w.map((old, k) => (k === i ? nativeEvent.layout.width : old)))} style={[styles.reading, place]}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.smallLabel, tabular, { color: theme.ink }]}>
            {texts[i]}
          </Text>
        </Animated.View>
      ))}
    </View>
  );
}

/** The knobs, and the line they lie on. */
const [KNOB, TRACK] = [28, 5];
/** Room for the values under the line. */
const FOOT = 34;
/** How far from an end a finger still takes it, and how far it can be pulled past the last value, in points. */
const [REACH, GIVE] = [30, 26];
/** Seconds a throw carries on. Little, because a range is set with care. */
const CARRY = 0.06;
const LAND = { ...springs.settle, energyThreshold: 1e-5 };

const styles = StyleSheet.create({
  root: { userSelect: 'none', alignSelf: 'stretch', cursor: 'pointer' },
  line: { position: 'absolute', left: 0, right: 0, bottom: (KNOB - TRACK) / 2, height: TRACK, borderRadius: TRACK / 2 },
  chosen: { right: undefined, borderRadius: 0, transformOrigin: '0% 50%' },
  knob: {
    position: 'absolute',
    left: 0,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#ffffff',
    boxShadow: '0px 0px 0px 0.5px rgba(0,0,0,0.06), 0px 1px 2px rgba(0,0,0,0.16), 0px 4px 10px rgba(0,0,0,0.16)',
  },
  reading: { position: 'absolute', left: 0, top: 12 },
});
