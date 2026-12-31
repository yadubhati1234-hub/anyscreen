import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, clamp, heardAs, lineAt, linePath, ltr, mouse, play, resample, springs, steppedBy, tabular, useSteps, useTheme } from '../../foundation';
import { between } from './between';

export type VersusChartProps = {
  /** What is compared: "Spent this month and last month". */
  label: string;
  /** What had come together by each day. It ends today. */
  now: readonly number[];
  /** The same for the time before, usually to its end. */
  before: readonly number[];
  /** The day that is read, an index into both. */
  value: number;
  onChange: (day: number) => void;
  /** Read out for a day: "On the 14th 214 € less than in November". */
  spoken: (day: number) => string;
  /** The top of the scale. */
  max: number;
  marks?: readonly { at: number; label: string }[];
  width: number;
  height: number;
  /** Back to the last day of `now` when the finger leaves. */
  returns?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const FOOT = 32;
/** Points per day in the filled area, so that its edge is as smooth as the lines. */
const FINE = 4;

/** Two times on top of each other, with a bar between the two lines: the difference at the finger. */
export function VersusChart({ label, now, before, value, onChange, spoken, max, marks = [], width, height, returns = true, haptics = true, style }: VersusChartProps) {
  const theme = useTheme();
  const steps = useSteps(5);
  const days = Math.max(now.length, before.length);
  const step = width / (days - 1);
  const last = Math.min(now.length, before.length) - 1;
  const deep = height - FOOT;

  const shapes = useMemo(() => {
    const y = (v: number) => deep - (v / max) * deep;
    const [a, b] = [now.map(y), before.map(y)];
    const both = Math.min(a.length, b.length);
    const fine = (ys: number[]) => resample(ys.slice(0, both), (both - 1) * FINE + 1);
    return { a, b, line: linePath(a, 0, step), old: linePath(b, 0, step), area: between(fine(a), fine(b), step / FINE) };
  }, [now, before, max, deep, step]);

  const day = useSharedValue(value);
  const held = useSharedValue(false);
  const picked = useSharedValue(value);
  useEffect(() => {
    picked.value = value;
    if (!held.value) day.value = withSpring(value, springs.settle);
  }, [value, day, held, picked]);
  const latest = useRef({ onChange, haptics });
  useEffect(() => {
    latest.current = { onChange, haptics };
  });
  const tell = useCallback((i: number) => {
    if (latest.current.haptics) play('tick');
    latest.current.onChange(i);
  }, []);
  useAnimatedReaction(
    () => Math.round(day.value),
    (i, was) => {
      if (was === null || i === was || !held.value || i === picked.value) return;
      picked.value = i;
      scheduleOnRN(tell, i);
    },
  );
  const read = (x: number) => {
    'worklet';
    held.value = true;
    day.value = withSpring(clamp(x / step, 0, last), springs.track);
  };
  const leave = () => {
    'worklet';
    held.value = false;
    const to = returns ? last : clamp(Math.round(day.value), 0, last);
    day.value = withSpring(to, springs.settle);
    if (to !== picked.value) scheduleOnRN(tell, to);
  };
  const pan = usePanGesture({ minDistance: 0, onBegin: (e) => read(e.x), onUpdate: (e) => read(e.x), onFinalize: leave });
  const hover = useHoverGesture({ enabled: mouse, onUpdate: (e) => read(e.x), onFinalize: leave });
  const hands = useSimultaneousGestures(pan, hover);

  // The bar between the two lines, with a dot on each of them.
  const ends = useDerivedValue(() => ({ x: day.value * step, a: lineAt(shapes.a, day.value), b: lineAt(shapes.b, day.value) }));
  const bar = useAnimatedStyle(() => {
    const { x, a, b } = ends.value;
    return { height: Math.abs(a - b), transform: [{ translateX: x - 3 }, { translateY: Math.min(a, b) }] };
  });
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: ends.value.x - 9 }, { translateY: ends.value.a - 9 }] }));
  const oldDot = useAnimatedStyle(() => ({ transform: [{ translateX: ends.value.x - 7 }, { translateY: ends.value.b - 7 }] }));

  return (
    <GestureDetector gesture={mouse ? hands : pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ text: spoken(value) })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy(({ nativeEvent }) => onChange(clamp(value + (nativeEvent.actionName === 'increment' ? 1 : -1), 0, last)))}
        style={[{ width, height }, ltr, styles.root, style]}
      >
        <Svg pointerEvents="none" width={width} height={deep}>
          <Path d={shapes.area.under} fill={alpha(theme.good, 0.16)} />
          <Path d={shapes.area.over} fill={alpha(theme.bad, 0.18)} />
          <Path d={shapes.old} fill="none" stroke={theme.faint} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 7" />
          <Path d={shapes.line} fill="none" stroke={steps[0].fill} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Animated.View pointerEvents="none" style={[styles.bar, { backgroundColor: theme.ink }, bar]} />
        <Animated.View pointerEvents="none" style={[styles.old, { backgroundColor: theme.ground, borderColor: theme.ink }, oldDot]} />
        <Animated.View pointerEvents="none" style={[styles.dot, { backgroundColor: theme.ink, borderColor: theme.ground }, dot]} />
        <View pointerEvents="none" style={styles.foot}>
          {marks.map((m) => (
            <Text key={m.label} maxFontSizeMultiplier={1.2} style={[styles.mark, tabular, { left: m.at * step - 40, color: theme.quiet }]}>{m.label}</Text>
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none' },
  bar: { position: 'absolute', left: 0, top: 0, width: 6 },
  dot: { position: 'absolute', left: 0, top: 0, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  old: { position: 'absolute', left: 0, top: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 20 },
  mark: { position: 'absolute', width: 80, textAlign: 'center', fontSize: 13, lineHeight: 20 },
});
