import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, Fade, lineAt, linePath, ltr, mix, mouse, play, resample, spring, springs, useFadeId, useTheme } from '../../foundation';
import { carriedOn, inSight, type Run, scaleOf } from './pen';

export type SparklineProps = {
  /** Said by a screen reader in place of the line: "Pulse at rest, down from 63 to 54 this year". */
  label: string;
  /** Give it a new list with one value more, and the line runs on. */
  values: readonly number[];
  width?: number;
  height?: number;
  kind?: 'line' | 'bars';
  /** The ends of the scale. Left out, they are the lowest and the highest value, and 0 at the foot of bars. */
  min?: number;
  max?: number;
  /** A value that gets a thin line across: a goal, or the average. */
  base?: number;
  /** The value that the dot rests on, by its index. Left out, it is the newest. Of bars it is the one that isn't pale. */
  mark?: number;
  /** A breath of the colour under a line. */
  area?: boolean;
  /** While a finger slides over it: which value is under it. Then null. */
  onRead?: (index: number | null) => void;
  color?: string;
  thickness?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** The line runs on like paper under a pen: no bounce, and slow enough to be seen. */
const RUN = spring(0.6, 1);

/** How strong the other bars are beside the one that is meant. */
const PALE = 0.32;

/** One bar with its middle at `x`, from `y` down to the foot. Its upper corners are round, and it is never lower than a dash. */
function barAt(x: number, y: number, wide: number, foot: number) {
  'worklet';
  const top = Math.min(foot - 2, y);
  const r = Math.min(wide * 0.28, 7, foot - top);
  const w = wide - 2 * r;
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M${f(x - wide / 2)} ${foot}V${f(top + r)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(w)}q${f(r)} 0 ${f(r)} ${f(r)}V${foot}Z`;
}

/** A chart as small as a word. It stands in a sentence, a row or a button, and runs on when there is a new value. */
export function Sparkline({ label, values, width = 72, height = 24, kind = 'line', min, max, base, mark, area = false, onRead, color, thickness = 2.5, haptics = true, style }: SparklineProps) {
  const theme = useTheme();
  const ink = color ?? theme.slab;
  const count = values.length;
  const dot = thickness * 1.6;
  const foot = kind === 'bars' ? (min ?? 0) : min;
  /** Room for half of the dot above and below a line. Bars stand on the edge itself. */
  const [top, edge] = kind === 'bars' ? [0, 0] : [dot, dot];
  const scale = useMemo(() => scaleOf(values, foot, max), [values, foot, max]);

  // From the values that were there to the new ones: either the paper runs on, or one line turns into the other.
  const before = useRef(values);
  const run = useSharedValue<{ on: Run | null; old: number[]; ys: number[]; scales: [number, number][] }>({ on: null, old: [...values], ys: [...values], scales: [scale, scale] });
  const t = useSharedValue(1);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = values;
    if (was === values && run.value.scales[1] === scale) return;
    run.value = { on: carriedOn(was, values), old: resample(was, count), ys: [...values], scales: [run.value.scales[1], scale] };
    t.value = 0;
    t.value = withSpring(1, RUN);
  }, [values, scale, count, run, t]);
  const heights = useDerivedValue(() => {
    const { on, old, ys, scales } = run.value;
    const now = t.value >= 1 ? ys : on ? inSight(on, ys.length, t.value) : ys.map((v, i) => mix(old[i], v, t.value));
    const [low, high] = [mix(scales[0][0], scales[1][0], t.value), mix(scales[0][1], scales[1][1], t.value)];
    return now.map((v) => top + (1 - (v - low) / (high - low)) * (height - top - edge));
  });

  /** The place under a finger, or -1. */
  const finger = useSharedValue(-1);
  const home = mark ?? count - 1;
  const at = useSharedValue(home);
  const bar = Math.max(1.5, (width / count) * 0.62);
  /** Where the first one is, and from one to the next. The outer bars are flush with the sides. */
  const start = kind === 'bars' ? bar / 2 : dot;
  const each = (width - 2 * start) / Math.max(1, count - 1);
  /** The bar that stands out while nobody reads. */
  const pick = kind === 'bars' ? (mark ?? -1) : -1;
  const drawn = useAnimatedProps(() => {
    if (kind === 'line') return { d: linePath(heights.value, dot, each), fillOpacity: 0 };
    return { d: heights.value.map((y, i) => barAt(start + i * each, y, bar, height)).join(''), fillOpacity: finger.value < 0 && pick < 0 ? 1 : PALE };
  });
  const under = useAnimatedProps(() => ({ d: kind === 'line' && area ? `${linePath(heights.value, dot, each)}V${height}H${dot}Z` : '' }));

  useEffect(() => {
    if (finger.value < 0) at.value = home;
  }, [home, at, finger]);
  const place = useAnimatedStyle(() => {
    const y = lineAt(heights.value, at.value);
    return { transform: [{ translateX: dot + at.value * each - dot }, { translateY: y - dot }] };
  });
  const one = useAnimatedProps(() => {
    const i = finger.value < 0 ? pick : Math.round(at.value);
    return { d: i < 0 ? '' : barAt(start + i * each, heights.value[i] ?? height, bar, height) };
  });

  const latest = useRef({ onRead, haptics });
  useEffect(() => {
    latest.current = { onRead, haptics };
  });
  const tell = useCallback((i: number) => {
    if (i >= 0 && latest.current.haptics) play('tick');
    latest.current.onRead?.(i < 0 ? null : i);
  }, []);
  useAnimatedReaction(
    () => finger.value,
    (i, was) => {
      if (was !== null && i !== was) scheduleOnRN(tell, i);
    },
  );
  const read = (x: number) => {
    'worklet';
    finger.value = clamp(Math.round((x - start) / each), 0, count - 1);
    at.value = kind === 'bars' ? finger.value : withSpring(clamp((x - dot) / each, 0, count - 1), springs.track);
  };
  const leave = () => {
    'worklet';
    if (finger.value < 0) return;
    finger.value = -1;
    at.value = withSpring(home, springs.settle);
  };
  const slide = usePanGesture({ enabled: !!onRead, activeOffsetX: [-3, 3], failOffsetY: [-12, 12], hitSlop: 14, onActivate: (e) => read(e.x), onUpdate: (e) => read(e.x), onFinalize: leave });
  const hover = useHoverGesture({ enabled: mouse && !!onRead, onUpdate: (e) => read(e.x), onFinalize: leave });
  const hands = useSimultaneousGestures(slide, hover);

  const rule = base === undefined ? null : dot + (1 - (base - scale[0]) / (scale[1] - scale[0])) * (height - 2 * dot);
  const id = useFadeId();
  return (
    <GestureDetector gesture={mouse ? hands : slide}>
      <View accessible accessibilityRole="image" accessibilityLabel={label} style={[{ width, height }, ltr, styles.root, style]}>
        <Svg pointerEvents="none" width={width} height={height}>
          {rule === null ? null : <Line x1={0} x2={width} y1={rule} y2={rule} stroke={ink} strokeWidth={1} strokeDasharray="1.5 3" strokeOpacity={0.7} />}
          {area && kind === 'line' ? (
            <>
              <Fade id={id} color={ink} from={0.22} to={0} />
              <AnimatedPath fill={`url(#${id})`} animatedProps={under} />
            </>
          ) : null}
          <AnimatedPath fill={kind === 'bars' ? ink : 'none'} stroke={kind === 'bars' ? 'none' : ink} strokeWidth={thickness} strokeLinecap="round" strokeLinejoin="round" animatedProps={drawn} />
          {kind === 'bars' ? <AnimatedPath fill={ink} animatedProps={one} /> : null}
        </Svg>
        {kind === 'line' ? <Animated.View pointerEvents="none" style={[styles.dot, { width: dot * 2, height: dot * 2, borderRadius: dot, backgroundColor: ink }, place]} /> : null}
      </View>
    </GestureDetector>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none' },
  dot: { position: 'absolute', left: 0, top: 0 },
});
