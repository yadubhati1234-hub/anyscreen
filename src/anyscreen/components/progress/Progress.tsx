import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import {
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { clamp, heardAs, isDark, Roll, spring, springs, useTheme } from '../../foundation';
import { beadAlong, beadRound, between } from './channel';
import { Bar, Ring } from './Flat';

export type ProgressProps = {
  /** From 0 to 1. Leave it out while nobody can say. */
  value?: number;
  /** What is under way, for a screen reader: "Downloading the map". */
  label: string;
  /** Shows the figure as well, in the ring or after the bar, for example `(v) => `${Math.round(v * 100)}%``. */
  format?: (value: number) => string;
  shape?: 'bar' | 'ring';
  /** Of the filling, as a hex value, on a tint of it. The theme's own colour unless you say. */
  color?: string;
  /** Across the ring. A bar is as wide as what it's in. */
  size?: number;
  /** How high a bar is, or how wide the band of a ring. It is crisp from 3 points on. */
  thickness?: number;
  /** Read out at the end. */
  doneLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** How far something has got. While nobody knows how much is left, a short piece runs to and fro, and then becomes the filling. */
export function Progress({
  value,
  label,
  format,
  shape = 'bar',
  color,
  size = 72,
  thickness = shape === 'ring' ? Math.max(3, size * 0.1) : 6,
  doneLabel = 'Done',
  style,
}: ProgressProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const ring = shape === 'ring';
  const waiting = value === undefined;
  const target = clamp(value ?? 0, 0, 1);
  // In the black theme objects are as dark as the page at night. There the button's colour does it.
  const tone = color ?? (theme.dark && isDark(theme.gloss) ? theme.slab : theme.gloss);

  const known = useSharedValue(waiting ? 0 : 1);
  const fill = useSharedValue(target);
  const goal = useSharedValue(target);
  const turn = useSharedValue(ring ? 0.5 : 0.18);
  /** The whole turn at which the filling of a ring begins. */
  const start = useSharedValue(0);

  useEffect(() => {
    const once = ring ? 1500 : 2400;
    scheduleOnUI(() => {
      'worklet';
      const from = turn.value;
      if (waiting) {
        // Filled, every whole turn looks the same, so the count can begin again.
        if (known.value > 0.999) start.value = 0;
        const at = known.value > 0.999 ? from % 1 : from;
        turn.value = at;
        if (!still) turn.value = withRepeat(withTiming(at + 1, { duration: once, easing: Easing.linear }), -1);
        known.value = withSpring(0, BECOME);
        return;
      }
      if (known.value > 0.999) return;
      // The bead goes on running while it becomes the filling, and in a ring always forward, to the next time it is at the top.
      if (ring) start.value = Math.ceil(beadRound(from).tail);
      turn.value = still ? from : withTiming(from + 1, { duration: once, easing: Easing.linear });
      known.value = withSpring(1, BECOME);
    });
  }, [waiting, still, ring, known, turn, start]);

  const before = useRef(target);
  useEffect(() => {
    // A new start is not something running out again.
    const again = target < before.current * 0.5;
    before.current = target;
    goal.value = target;
    fill.value = withSpring(target, again ? springs.settle : SURGE);
  }, [target, fill, goal]);

  const done = target === 1;
  const spoken = useRef(done);
  useEffect(() => {
    if (done && !spoken.current) AccessibilityInfo.announceForAccessibility(`${label}, ${doneLabel}`);
    spoken.current = done;
  }, [done, label, doneLabel]);

  const run = useDerivedValue(() => {
    const bead = ring ? beadRound(turn.value) : beadAlong(turn.value);
    const at = between(bead, clamp(fill.value, 0, 1), clamp(known.value, 0, 1), start.value);
    // The front is drawn out while it is pushed and flattens as it falls back, more the further it still has to go.
    const push = clamp((goal.value - fill.value) * 9, -0.5, 0.6) * known.value * clamp((1 - fill.value) / 0.03, 0, 1);
    return { ...at, bulge: 1 + push };
  });

  const [width, setWidth] = useState(0);
  const figure = format ? (
    <Roll
      text={waiting ? '' : format(target)}
      value={target}
      size={ring ? Math.min(size * 0.26, (size - 2 * thickness) * 0.34) : 15}
      weight="600"
      color={theme.ink}
      align={ring ? 'center' : 'left'}
    />
  ) : null;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      {...heardAs(waiting ? undefined : { min: 0, max: 100, now: Math.round(target * 100), text: format?.(target) })}
      accessibilityState={{ busy: !done }}
      aria-busy={!done}
      style={[ring ? { width: size, height: size } : styles.row, style]}
    >
      {ring ? (
        <Ring size={size} thickness={thickness} run={run} color={tone} />
      ) : (
        <View style={[styles.channel, { height: thickness }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width ? <Bar width={width} thickness={thickness} run={run} color={tone} /> : null}
        </View>
      )}
      {figure ? <View style={ring ? styles.middle : styles.after}>{figure}</View> : null}
    </View>
  );
}

/** It has weight: a step makes it run 8% too far, and it settles in a little over half a second. */
const SURGE = spring(0.52, 0.62);
/** From bead to filling. Without a bounce, because it is on its way while the filling already surges. */
const BECOME = spring(0.7, 1);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  channel: { flex: 1 },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  after: { width: 48, paddingLeft: 12 },
});
