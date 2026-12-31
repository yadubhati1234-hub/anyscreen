import { useCallback, useEffect, useRef } from 'react';
import { type AccessibilityActionEvent, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, interpolateColor, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, heardAs, ltr, play, progress, rubber, spring, springs, steppedBy, tabular, useEcho, useHoverOn, useSteps, useTheme } from '../../foundation';

export type Range = {
  id: string;
  low: number;
  high: number;
  /** Under the bar. Leave it out where there is no room for a word. */
  label?: string;
  /** Said by a screen reader: "Friday 25 December". */
  spoken?: string;
};

export type RangeChartProps = {
  label: string;
  ranges: readonly Range[];
  /** Where the line lies. What is above it is lit, and a bar that is all above it stands out. */
  line: number;
  /** Called on every step while the line is pulled. */
  onLine: (line: number) => void;
  step?: number;
  /** The scale, from the foot to the top of the chart. */
  min: number;
  max: number;
  /** The one whose word is marked. Tell its two values beside the chart. */
  selected?: string;
  onSelect?: (id: string) => void;
  format?: (value: number) => string;
  width: number;
  height: number;
  /** Width of a bar. */
  thickness?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const FOOT = 32;
const SIDE = 24;
/** A bar takes a breath when the line lets go of it. */
const BREATH = spring(0.4, 0.45);

/** From the lowest to the highest of each day, as bars, with a line across them that can be pulled up and down. */
export function RangeChart({ label, ranges, line, onLine, step = 0.1, min, max, selected, onSelect, format = String, width, height, thickness = 12, haptics = true, style }: RangeChartProps) {
  const theme = useTheme();
  const [strong, , , pale, least] = useSteps(5);
  const deep = height - FOOT;
  const perUnit = deep / (max - min);
  const each = (width - 2 * SIDE - thickness) / (ranges.length - 1);
  const yOf = (value: number) => (max - value) * perUnit;

  const level = useSharedValue(line);
  const from = useSharedValue(0);
  const held = useSharedValue(0);
  const own = useRef(line);
  const echo = useEcho(line, (to) => {
    own.current = to;
    level.value = withSpring(to, springs.settle);
  });

  const latest = useRef({ onLine, onSelect, ranges, haptics });
  useEffect(() => {
    latest.current = { onLine, onSelect, ranges, haptics };
  });
  const tell = useCallback((value: number, passed: boolean) => {
    const to = Number(value.toFixed(6));
    if (to === own.current) return;
    own.current = to;
    // Letting go of a bar matters more than a step of the line.
    if (latest.current.haptics) play(passed ? 'notch' : 'tick');
    echo(to);
    latest.current.onLine(to);
  }, [echo]);
  const snapped = (value: number) => {
    'worklet';
    return Math.round(clamp(value, min, max) / step) * step;
  };
  const lows = ranges.map((r) => r.low);
  useAnimatedReaction(
    () => ({ at: snapped(level.value), clear: lows.filter((low) => low >= snapped(level.value) - 1e-6).length, held: held.value > 0 }),
    (now, was) => {
      if (was && now.held && now.at !== was.at) scheduleOnRN(tell, now.at, now.clear !== was.clear);
    },
    [lows, min, max, step],
  );

  const pick = useCallback((i: number) => latest.current.onSelect?.(latest.current.ranges[i].id), []);
  const pull = usePanGesture({
    activeOffsetY: [-3, 3],
    onBegin: () => {
      cancelAnimation(level);
      held.value = withSpring(1, springs.snap);
    },
    onActivate: () => {
      from.value = level.value;
    },
    onUpdate: (e) => {
      level.value = rubber(from.value - e.translationY / perUnit, min, max, 40 / perUnit);
    },
    onFinalize: () => {
      level.value = withSpring(snapped(level.value), springs.snap);
      held.value = withSpring(0, springs.settle);
    },
  });
  const tap = useTapGesture({
    enabled: !!onSelect,
    onDeactivate: (e) => {
      if (!e.canceled) scheduleOnRN(pick, clamp(Math.round((e.x - SIDE - thickness / 2) / each), 0, ranges.length - 1));
    },
  });
  const hands = useExclusiveGestures(pull, tap);

  const { at: near, hover } = useHoverOn((x) => clamp(Math.round((x - SIDE - thickness / 2) / each), 0, ranges.length - 1));
  const across = useAnimatedStyle(() => ({ transform: [{ translateY: (max - level.value) * perUnit }] }));
  const act = (e: AccessibilityActionEvent) => onLine(Number(clamp(line + (e.nativeEvent.actionName === 'increment' ? step : -step), min, max).toFixed(6)));
  const clear = ranges.filter((r) => r.low >= line - 1e-6);

  return (
    // A tap that is switched off resets `touch-action`, and a phone's browser would then take the finger for scrolling.
    <GestureDetector gesture={onSelect ? hands : pull}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ text: `${format(line)}. ${clear.length} of ${ranges.length}${clear.length ? `: ${clear.map((r) => r.spoken ?? r.label).join(', ')}` : ''}` })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy(act)}
        {...hover}
        style={[{ width, height }, ltr, styles.root, style]}
      >
        {selected ? <Marker x={SIDE + Math.max(0, ranges.findIndex((r) => r.id === selected)) * each + thickness / 2} top={deep + 6} fill={theme.press} /> : null}
        {ranges.map((range, i) => (
          <Bar
            key={range.id}
            range={range}
            level={level}
            snap={step / 2}
            x={SIDE + i * each}
            top={yOf(range.high)}
            tall={(range.high - range.low) * perUnit}
            perUnit={perUnit}
            thickness={thickness}
            tones={[strong.fill, pale.fill, least.fill, theme.quiet, theme.ink]}
            index={i}
            near={near}
            foot={deep + 8}
          />
        ))}
        <Animated.View pointerEvents="none" style={[styles.line, { width }, across]}>
          <View style={[styles.stroke, { backgroundColor: theme.ink }]} />
          <Grip held={held} fill={theme.ink} ink={theme.ground} text={format(line)} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

type BarProps = {
  range: Range;
  level: SharedValue<number>;
  /** Half a step: the line counts from where it will come to rest. */
  snap: number;
  x: number;
  top: number;
  tall: number;
  perUnit: number;
  thickness: number;
  /** Above the line when all of it is, above the line when it isn't, below it, and the two for its word. */
  tones: readonly [string, string, string, string, string];
  index: number;
  /** The bar under the mouse. */
  near: SharedValue<number>;
  foot: number;
};

function Bar({ index, near, range, level, snap, x, top, tall, perUnit, thickness, tones, foot }: BarProps) {
  const clear = useDerivedValue(() => (range.low >= level.value - snap ? 1 : 0));
  const breath = useSharedValue(clear.value);
  useAnimatedReaction(
    () => clear.value,
    (now, was) => {
      if (was !== null && now !== was) breath.value = withSpring(now, BREATH);
    },
  );
  const closer = useDerivedValue(() => withSpring(near.value === index ? 0.25 : 0, springs.snap));
  const wide = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + 0.3 * breath.value + closer.value }] }));
  // Two bars behind a window each, which meet at the line. Only the windows move.
  const cut = useDerivedValue(() => clamp((range.high - level.value) * perUnit, 0, tall));
  const upper = useAnimatedStyle(() => ({ transform: [{ translateY: cut.value - tall }] }));
  const upperBar = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(progress(breath.value, 0, 1), [0, 1], [tones[1], tones[0]]), transform: [{ translateY: tall - cut.value }] }));
  const word = useAnimatedStyle(() => ({ color: interpolateColor(progress(breath.value, 0, 1), [0, 1], [tones[3], tones[4]]) }));
  const bar = { width: thickness, height: tall, borderRadius: thickness / 2 };
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.bar, bar, { left: x, top }, wide]}>
        <View style={[bar, { backgroundColor: tones[2] }]} />
        <Animated.View style={[styles.window, { width: thickness, height: tall }, upper]}>
          <Animated.View style={[bar, upperBar]} />
        </Animated.View>
      </Animated.View>
      {range.label ? (
        <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.word, tabular, { left: x + thickness / 2 - 20, top: foot }, word]}>{range.label}</Animated.Text>
      ) : null}
    </>
  );
}

/** Goes to the word of the bar that was tapped. */
function Marker({ x, top, fill }: { x: number; top: number; fill: string }) {
  const at = useSharedValue(x);
  useEffect(() => {
    at.value = withSpring(x, springs.snap);
  }, [x, at]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: at.value - 14 }] }));
  return <Animated.View pointerEvents="none" style={[styles.marker, { top, backgroundColor: fill }, place]} />;
}

function Grip({ held, fill, ink, text }: { held: SharedValue<number>; fill: string; ink: string; text: string }) {
  const grown = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.12 * held.value }] }));
  return (
    <Animated.View style={[styles.grip, { backgroundColor: fill }, grown]}>
      <Text maxFontSizeMultiplier={1.2} style={[styles.value, tabular, { color: ink }]}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 0, cursor: 'pointer', userSelect: 'none' },
  bar: { position: 'absolute', overflow: 'hidden' },
  window: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  word: { position: 'absolute', width: 40, textAlign: 'center', fontSize: 13, lineHeight: 20, fontWeight: '500' },
  marker: { position: 'absolute', left: 0, width: 28, height: 24, borderRadius: 8 },
  line: { position: 'absolute', left: 0, top: -1, height: 2, justifyContent: 'center' },
  stroke: { height: 2 },
  grip: { position: 'absolute', right: 12, height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: 'center' },
  value: { fontSize: 15, lineHeight: 20, fontWeight: '600', letterSpacing: -0.2 },
});
