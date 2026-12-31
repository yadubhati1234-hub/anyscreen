import { useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { buzz, clamp, heardAs, isDark, ltr, mix, mouse, springs, tabular, toValue, type, unresist, useHover, useNotches, useTheme, useTones } from '../../foundation';
import { hold, unhold } from './hold';

export type SliderProps = {
  /** What is being set: "Bass". Written above the bar, and read out. */
  label: string;
  value: number;
  /** Called as it moves. */
  onChange: (value: number) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (value: number) => void;
  min?: number;
  max?: number;
  /** Give it only when the steps matter: each one then ticks. Without it, it moves in hundredths and is silent. */
  step?: number;
  /** The value the filled part grows from: the middle for a balance. `min` unless you say. */
  from?: number;
  /** How a value is written and read out. A percentage of the way from `min` to `max` unless you say. */
  format?: (value: number) => string;
  /** A word under each end: `['Left', 'Right']`. */
  ends?: readonly [string, string];
  /** Only the bar, for a row that has its own words. The value still shows in a bubble while it is held. */
  bare?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A bar with a round knob, pushed from anywhere on it. Held, the bar gets thicker. The value stands still at the end of the line, where no finger covers it. */
export function Slider({
  label,
  value,
  onChange,
  onSettle,
  min = 0,
  max = 1,
  step,
  from = min,
  format = (v) => `${Math.round(((v - min) / (max - min)) * 100)}%`,
  ends,
  bare = false,
  haptics = true,
  style,
}: SliderProps) {
  const theme = useTheme();
  const { grey } = useTones();
  const [width, setWidth] = useState(0);
  const run = Math.max(1, width - KNOB);

  const by = step ?? (max - min) / 100;
  const each = run / Math.max(1, Math.round((max - min) / by));
  const { position, count, index, grab, drag, release, go, adjustable } = useNotches(
    { value, onChange, onSettle, min, max, step: by, haptics: haptics && step !== undefined },
    { give: GIVE / each, carry: 0.09 },
  );
  const now = toValue(index, min, by);

  const home = clamp(Math.round((from - min) / by), 0, count);
  /** The filled part grows from inside the bar, so there is a dot where it begins. */
  const split = home > 0 && home < count;
  const places = [0, home, count];
  const reach = REACH / each;

  /** The middle of the knob, in points from the left. */
  const x = useDerivedValue(() => KNOB / 2 + position.value * each, [each]);
  const held = useSharedValue(0);
  const alone = haptics && step === undefined;
  useAnimatedReaction(
    () => (position.value <= 0 || position.value >= count ? 'stop' : split && Math.round(position.value) === home ? 'notch' : null),
    (at, was) => {
      if (alone && at && at !== was && held.value > 0.5) buzz(at);
    },
    [alone, count, split, home],
  );

  /** Where the finger would have to be, and where that puts the mark, in steps. */
  const finger = useSharedValue(0);
  const shown = useSharedValue(0);
  const last = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: mouse ? [-1, 1] : [-4, 4],
    failOffsetY: [-12, 12],
    // Lets a browser scroll the page from here.
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    onBegin: () => {
      grab();
      const inside = clamp(position.value, 0, count);
      shown.value = inside + unresist(position.value - inside, GIVE / each);
      finger.value = unhold(shown.value, places, reach);
      // Not at once: the finger may only be on its way to scroll the page.
      held.value = withDelay(70, withSpring(1, springs.snap));
    },
    onActivate: (e) => {
      last.value = e.translationX;
      held.value = withSpring(1, springs.snap);
    },
    onUpdate: (e) => {
      finger.value += (e.translationX - last.value) / each;
      last.value = e.translationX;
      const to = hold(finger.value, places, reach);
      drag(to - shown.value);
      shown.value = to;
    },
    onDeactivate: (e) => release(e.canceled ? 0 : e.velocityX / each),
    onFinalize: () => {
      release(0);
      held.value = withSpring(0, springs.settle);
    },
  });

  /** Where the row with the bar begins. The words above it are no place to tap. */
  const [top, setTop] = useState(0);
  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error As above.
    touchAction: 'pan-y',
    onActivate: (e) => {
      if (e.y < top || e.y > top + ROW || Math.abs(e.x - x.value) < KNOB / 2) return;
      go(hold((e.x - KNOB / 2) / each, places, reach));
    },
  });
  const hands = useExclusiveGestures(pan, tap);
  const { over, hover } = useHover();

  const middle = KNOB / 2 + home * each;
  /** Past an end the bar gets longer that way, and thinner, like a rubber band. */
  const track = useAnimatedStyle(() => {
    const past = Math.max(-position.value, position.value - count, 0) * each;
    const height = mix(mix(REST, NEAR, over.value), HELD, held.value) * (1 - 0.4 * Math.min(1, past / GIVE));
    const start = Math.min(0, x.value - KNOB / 2);
    return { left: start, width: Math.max(width, x.value + KNOB / 2) - start, top: (ROW - height) / 2, height, borderRadius: height / 2 };
  }, [count, each, width]);
  const filled = useAnimatedStyle(() => {
    const start = Math.min(0, x.value - KNOB / 2);
    const [from, to] = [home === 0 ? start : home === count ? Math.max(width, x.value + KNOB / 2) : middle, x.value];
    return { left: Math.min(from, to) - start, width: Math.abs(to - from) };
  }, [middle, width, home, count]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - KNOB / 2 }, { scale: mix(1 + 0.07 * over.value, 1.14, held.value) }] }));

  const [wide, setWide] = useState(0);
  const bubble = useAnimatedStyle(() => ({
    opacity: wide ? clamp(held.value, 0, 1) : 0,
    transform: [{ translateX: clamp(x.value, wide / 2, width - wide / 2) - wide / 2 }, { translateY: 8 * (1 - held.value) }, { scale: mix(0.8, 1, held.value) }],
  }), [wide, width]);

  // On a black page black can't fill anything, so there it is white.
  const strong = theme.dark && isDark(theme.gloss) ? theme.slab : theme.gloss;
  return (
    <GestureDetector gesture={hands}>
      <View
        {...adjustable}
        {...hover}
        accessibilityLabel={label}
        {...heardAs({ text: format(now) })}
        onAccessibilityAction={(e) => {
          // A tenth at a time without steps: a hundred double taps would be no use to anybody.
          const jump = step ?? (max - min) / 10;
          const next = clamp(now + (e.nativeEvent.actionName === 'increment' ? jump : -jump), min, max);
          onChange(next);
          onSettle?.(next);
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.root, ltr, style]}
      >
        {bare ? null : (
          <View style={styles.line}>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.label, styles.label, { color: theme.ink }]}>
              {label}
            </Text>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.label, tabular, { color: theme.quiet }]}>
              {format(now)}
            </Text>
          </View>
        )}
        <View onLayout={(e) => setTop(e.nativeEvent.layout.y)} style={styles.row}>
          {width ? (
            <>
              <Animated.View style={[styles.track, { backgroundColor: theme.dark ? theme.press : grey(0.89) }, track]}>
                <Animated.View style={[styles.filled, { backgroundColor: strong }, filled]} />
              </Animated.View>
              {split ? <View style={[styles.origin, { left: middle - 2, backgroundColor: theme.faint }]} /> : null}
              <Animated.View style={[styles.knob, knob]} />
            </>
          ) : null}
          {bare ? (
            <Animated.View pointerEvents="none" onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={[styles.bubble, { backgroundColor: theme.ink }, bubble]}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.smallLabel, tabular, { color: theme.ground }]}>
                {format(now)}
              </Text>
            </Animated.View>
          ) : null}
        </View>
        {ends ? (
          <View style={styles.ends}>
            {ends.map((end) => (
              <Text key={end} maxFontSizeMultiplier={1.4} style={[type.caption, { color: theme.quiet }]}>
                {end}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** How thick the bar is, let go, under a mouse, and held. */
const [REST, NEAR, HELD] = [6, 8, 12];
/** The knob, and the height of the row it moves in. */
const [KNOB, ROW] = [28, 44];
/** How far it can be pulled past an end. */
const GIVE = 34;
/** How near the origin or an end it holds on. */
const REACH = 12;

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', userSelect: 'none' },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  label: { flexShrink: 1 },
  row: { height: ROW, cursor: 'pointer' },
  track: { position: 'absolute', overflow: 'hidden' },
  filled: { position: 'absolute', top: 0, bottom: 0 },
  origin: { position: 'absolute', top: ROW / 2 + 11, width: 4, height: 4, borderRadius: 2 },
  knob: {
    position: 'absolute',
    left: 0,
    top: (ROW - KNOB) / 2,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#ffffff',
    boxShadow: '0px 0px 0px 0.5px rgba(0,0,0,0.06), 0px 1px 2px rgba(0,0,0,0.16), 0px 4px 10px rgba(0,0,0,0.16)',
  },
  bubble: { position: 'absolute', left: 0, bottom: ROW + 2, borderRadius: 10, borderCurve: 'continuous', paddingHorizontal: 11, paddingVertical: 5 },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
});
