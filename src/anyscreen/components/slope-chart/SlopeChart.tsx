import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, ltr, mix, play, spring, tabular, useHoverOn, useSteps, useTheme } from '../../foundation';
import { spread } from '../line-chart';
import { alongside, nearestLine } from './lines';

export type Slope = { id: string; name: string; from: number; to: number };

export type SlopeChartProps = {
  /** What was measured twice: "Five kilometres, in March and now". */
  label: string;
  /** Two to about ten. */
  slopes: readonly Slope[];
  value: string;
  onChange: (id: string) => void;
  /** Written above the two sides: `['March', 'Now']`. */
  ends: readonly [string, string];
  format?: (value: number) => string;
  /** Written along the chosen line: "4:30 faster". */
  change?: (difference: number) => string;
  width: number;
  height: number;
  /** Room for the names and the first values, and for the second ones. */
  left?: number;
  right?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SIDE = 24;
const HEAD = 40;
/** Two names on one side are never closer than this. */
const LINE = 26;
/** The far end of the strong line comes a little after the near one, so it swings over like a lever. */
const NEAR = spring(0.32, 0.82);
const FAR = spring(0.42, 0.74);

/** Two moments and a line for each one between them. The strong line swings to whoever is nearest to the finger, and says what has changed. */
export function SlopeChart({ label, slopes, value, onChange, ends, format = String, change, width, height, left = 136, right = 72, haptics = true, style }: SlopeChartProps) {
  const theme = useTheme();
  const steps = useSteps(5);
  const [x1, x2] = [SIDE + left, width - SIDE - right];
  const [low, high] = [Math.min(...slopes.flatMap((s) => [s.from, s.to])), Math.max(...slopes.flatMap((s) => [s.from, s.to]))];
  const yOf = (v: number) => HEAD + 14 + ((high - v) / (high - low || 1)) * (height - HEAD - 28);
  const lines = slopes.map((s) => ({ y1: yOf(s.from), y2: yOf(s.to) }));
  const names = useMemo(() => {
    const y = (v: number) => HEAD + 14 + ((high - v) / (high - low || 1)) * (height - HEAD - 28);
    return [spread(slopes.map((s) => y(s.from)), LINE, HEAD + 14, height - 14), spread(slopes.map((s) => y(s.to)), LINE, HEAD + 14, height - 14)];
  }, [slopes, high, low, height]);
  const chosen = Math.max(0, slopes.findIndex((s) => s.id === value));

  const a = useSharedValue(lines[chosen].y1);
  const b = useSharedValue(lines[chosen].y2);
  const said = useSharedValue(chosen);
  const [goalA, goalB] = [lines[chosen].y1, lines[chosen].y2];
  useEffect(() => {
    said.value = chosen;
    a.value = withSpring(goalA, NEAR);
    b.value = withSpring(goalB, FAR);
  }, [chosen, goalA, goalB, said, a, b]);

  // At first nothing has changed yet. Then each line swings to where it is now.
  const still = useReducedMotion();
  const out = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    out.value = withSpring(1, spring(0.8, 0.78));
  }, [out]);

  const latest = useRef({ slopes, onChange, haptics });
  useEffect(() => {
    latest.current = { slopes, onChange, haptics };
  });
  const tell = useCallback((i: number) => {
    if (latest.current.haptics) play('tick');
    latest.current.onChange(latest.current.slopes[i].id);
  }, []);
  const read = (x: number, y: number) => {
    'worklet';
    // On the names it goes by the names, which can stand a little beside the ends of their lines.
    const t = clamp((x - x1) / (x2 - x1), 0, 1);
    const i = nearestLine(t === 0 || t === 1 ? names[t].map((at) => ({ y1: at, y2: at })) : lines, t, y, said.value);
    if (i < 0 || i === said.value) return;
    said.value = i;
    scheduleOnRN(tell, i);
  };
  const pan = usePanGesture({ minDistance: 0, onBegin: (e) => read(e.x, e.y), onUpdate: (e) => read(e.x, e.y) });

  const { hover } = useHoverOn((x, y) => {
    read(x, y);
    return said.value;
  });

  const strong = useAnimatedProps(() => ({ y1: a.value, y2: mix(a.value, b.value, out.value) }));
  const dotA = useAnimatedProps(() => ({ cy: a.value }));
  const dotB = useAnimatedProps(() => ({ cy: mix(a.value, b.value, out.value) }));
  const words = useAnimatedStyle(() => {
    const { x, y, lean } = alongside(x1, a.value, x2, mix(a.value, b.value, out.value), 19);
    return { transform: [{ translateX: x - 90 }, { translateY: y - 14 }, { rotate: `${lean}rad` }] };
  });
  const one = slopes[chosen];
  return (
    <GestureDetector gesture={pan}>
      <View accessibilityLabel={label} accessibilityRole="list" {...hover} style={[{ width, height }, ltr, styles.root, style]}>
        <Text maxFontSizeMultiplier={1.2} style={[styles.end, { right: width - x1, color: theme.quiet }]}>{ends[0]}</Text>
        <Text maxFontSizeMultiplier={1.2} style={[styles.end, { left: x2, color: theme.quiet }]}>{ends[1]}</Text>
        <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
          {[x1, x2].map((x) => <Line key={x} x1={x} y1={HEAD} x2={x} y2={height} stroke={theme.line} strokeWidth={1.5} />)}
          {slopes.map((s, i) => <Thin key={s.id} {...lines[i]} {...{ x1, x2, out }} fill={steps[3].fill} />)}
          <AnimatedLine x1={x1} x2={x2} stroke={steps[0].fill} strokeWidth={5} animatedProps={strong} />
          <AnimatedCircle cx={x1} r={7} fill={theme.ground} stroke={steps[0].fill} strokeWidth={4.5} animatedProps={dotA} />
          <AnimatedCircle cx={x2} r={7} fill={theme.ground} stroke={steps[0].fill} strokeWidth={4.5} animatedProps={dotB} />
        </Svg>
        {slopes.map((s, i) => (
          <View key={s.id} accessible accessibilityRole="button" accessibilityLabel={`${s.name}: ${format(s.from)}, then ${format(s.to)}${change ? `, ${change(s.to - s.from)}` : ''}`} accessibilityState={{ selected: i === chosen }} aria-selected={i === chosen} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => onChange(s.id)} pointerEvents="none" style={StyleSheet.absoluteFill}>
            <View style={[styles.row, { left: SIDE, width: left - 18, top: names[0][i] - 12 }]}>
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.name, i === chosen ? { color: theme.ink, fontWeight: '700' } : { color: theme.quiet }]}>{s.name}</Text>
              <Text maxFontSizeMultiplier={1.2} style={[styles.value, tabular, i === chosen ? { color: theme.ink, fontWeight: '700' } : { color: theme.quiet }]}>{format(s.from)}</Text>
            </View>
            <Text maxFontSizeMultiplier={1.2} style={[styles.value, styles.then, tabular, { left: x2 + 18, top: names[1][i] - 12 }, i === chosen ? { color: theme.ink, fontWeight: '700' } : { color: theme.quiet }]}>{format(s.to)}</Text>
          </View>
        ))}
        {change ? (
          <Animated.View pointerEvents="none" style={[styles.words, words]}>
            <Text allowFontScaling={false} style={[styles.change, tabular, { color: theme.tint, backgroundColor: theme.ground }]}>{change(one.to - one.from)}</Text>
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

function Thin({ x1, x2, y1, y2, out, fill }: { x1: number; x2: number; y1: number; y2: number; out: SharedValue<number>; fill: string }) {
  const line = useAnimatedProps(() => ({ y2: mix(y1, y2, out.value) }), [y1, y2]);
  const end = useAnimatedProps(() => ({ cy: mix(y1, y2, out.value) }), [y1, y2]);
  return (
    <>
      <AnimatedLine x1={x1} y1={y1} x2={x2} stroke={fill} strokeWidth={2.5} animatedProps={line} />
      <Circle cx={x1} cy={y1} r={4.5} fill={fill} />
      <AnimatedCircle cx={x2} r={4.5} fill={fill} animatedProps={end} />
    </>
  );
}

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({
  root: { flexShrink: 0, cursor: 'pointer', userSelect: 'none' },
  end: { position: 'absolute', top: 0, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  row: { position: 'absolute', height: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flexShrink: 1, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  value: { flexShrink: 0, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  then: { position: 'absolute' },
  words: { position: 'absolute', left: 0, top: 0, width: 180, height: 28, alignItems: 'center', justifyContent: 'center' },
  change: { fontSize: 15, lineHeight: 20, fontWeight: '700', letterSpacing: -0.1, paddingHorizontal: 6 },
});
