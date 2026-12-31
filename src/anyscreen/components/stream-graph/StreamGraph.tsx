import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, heardAs, ltr, mouse, play, progress, spring, springs, steppedBy, tabular, useHoverOn, useKinds, useTheme, useTones } from '../../foundation';
import { type Banks, banksOf, layerPath, parted, widest } from './banks';

export type Stream = { id: string; name: string; /** One for each point in time. */ values: readonly number[] };
/** A layer, and a point in time. */
export type StreamSpot = { id: string; at: number };

export type StreamGraphProps = {
  /** What is counted: "Birds at the feeder". */
  label: string;
  /** From left to right, three to about eight. All with the same number of values. */
  streams: readonly Stream[];
  value: StreamSpot;
  onChange: (value: StreamSpot) => void;
  /** Written at the line under the finger: "14 Feb". */
  point: (at: number) => string;
  /** Written down the side. */
  marks?: readonly { at: number; label: string }[];
  /** How often a value is evened out with its neighbours before it is drawn. With 0 the banks show every single count. */
  calm?: number;
  width: number;
  height: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SIDE = 24;
/** Room for the marks. */
const MARGIN = 68;
/** How far apart the stream is pushed on either side, and how far up and down one sees it. */
const PUSH = 9;
const REACH = 74;
const PART = spring(0.42, 0.72);

/** Amounts of several things over time as one stream that runs down the screen. It parts around the layer under the finger. */
export function StreamGraph({ label, streams, value, onChange, point, marks = [], calm = 2, width, height, haptics = true, style }: StreamGraphProps) {
  const theme = useTheme();
  const last = streams[0].values.length - 1;
  const samples = Math.round(height / 9);
  const step = height / (samples - 1);
  const banks = useMemo(() => banksOf(streams.map((s) => s.values), samples, MARGIN + PUSH, width - MARGIN - PUSH * 2 - 12, calm), [streams, samples, width, calm]);
  const chosen = Math.max(0, streams.findIndex((s) => s.id === value.id));
  const yOf = (at: number) => (at / last) * height;

  const middle = useSharedValue(yOf(value.at));
  const held = useSharedValue(false);
  const said = useSharedValue({ i: chosen, at: value.at });
  const goal = yOf(value.at);
  useEffect(() => {
    said.value = { i: chosen, at: value.at };
    if (!held.value && !(mouse && Math.abs(middle.value - goal) < yOf(0.6))) middle.value = withSpring(goal, springs.settle);
  }, [chosen, value.at, goal, said, held, middle]);

  const latest = useRef({ streams, onChange, haptics });
  useEffect(() => {
    latest.current = { streams, onChange, haptics };
  });
  const tell = useCallback((i: number, at: number, other: boolean) => {
    if (latest.current.haptics) play(other ? 'notch' : 'tick');
    latest.current.onChange({ id: latest.current.streams[i].id, at });
  }, []);
  const read = (x: number, y: number) => {
    'worklet';
    const down = clamp(y, 0, height);
    middle.value = withSpring(down, springs.track);
    const s = Math.round(down / step);
    const at = Math.round((down / height) * last);
    // The one it is on keeps the finger a little longer than its own width.
    const now = said.value.i;
    let i = x < banks[0].near[s] ? 0 : banks.length - 1;
    for (let k = 0; k < banks.length; k++) if (x >= banks[k].near[s] && x < banks[k].far[s]) i = k;
    if (x > banks[now].near[s] - 5 && x < banks[now].far[s] + 5) i = now;
    if (i === now && at === said.value.at) return;
    said.value = { i, at };
    scheduleOnRN(tell, i, at, i !== now);
  };
  // The line follows a mouse as it follows a finger.
  const { hover } = useHoverOn((x, y) => {
    if (y >= 0 && y <= height) read(x, y);
    return 0;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      held.value = true;
      read(e.x, e.y);
    },
    onUpdate: (e) => read(e.x, e.y),
    onFinalize: () => {
      held.value = false;
      middle.value = withSpring((said.value.at / last) * height, springs.settle);
    },
  });

  const line = useAnimatedStyle(() => ({ transform: [{ translateY: middle.value }] }));
  const flag = useAnimatedStyle(() => ({ transform: [{ translateY: clamp(middle.value - 24, 0, height - 20) }] }), [height]);
  const go = (name: string) => {
    if (name === 'other') onChange({ id: streams[(chosen + 1) % streams.length].id, at: value.at });
    else onChange({ id: value.id, at: clamp(value.at + (name === 'increment' ? 1 : -1), 0, last) });
  };
  return (
    <GestureDetector gesture={pan}>
      <View
        {...hover}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ text: `${point(value.at)}, ${streams[chosen].name}: ${streams[chosen].values[value.at]}` })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'other', label: 'Next layer' }]}
        {...steppedBy((e) => go(e.nativeEvent.actionName))}
        style={[{ width, height }, ltr, styles.root, style]}
      >
        <Svg pointerEvents="none" width={width} height={height} style={StyleSheet.absoluteFill}>
          {streams.map((s, i) => <Layer key={s.id} {...{ i, chosen, step, middle }} count={streams.length} bank={banks[i]} />)}
        </Svg>
        <Animated.View pointerEvents="none" style={[styles.line, { width, backgroundColor: theme.ink }, line]} />
        {streams.map((s, i) => <Name key={s.id} name={s.name} {...{ i, chosen, step, middle }} count={streams.length} bank={banks[i]} />)}
        {marks.map((m) => <Mark key={m.label} y={yOf(m.at)} label={m.label} middle={middle} />)}
        <Animated.View pointerEvents="none" style={[styles.flag, flag]}>
          <Text maxFontSizeMultiplier={1.2} style={[styles.date, tabular, { color: theme.ink }]}>{point(value.at)}</Text>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

type LayerProps = { i: number; chosen: number; count: number; bank: Banks; step: number; middle: SharedValue<number> };

/** Which way a layer gives way: to the left, to the right, or not at all. */
function usePush(i: number, chosen: number) {
  const push = useSharedValue(Math.sign(i - chosen) * PUSH);
  useEffect(() => {
    push.value = withSpring(Math.sign(i - chosen) * PUSH, PART);
  }, [i, chosen, push]);
  return push;
}

/** How far a layer is lit, from 0 to 1. */
function useLight(chosen: boolean) {
  const on = useSharedValue(chosen ? 1 : 0);
  useEffect(() => {
    on.value = withSpring(chosen ? 1 : 0, springs.snap);
  }, [chosen, on]);
  return on;
}

function Layer({ i, chosen, count, bank, step, middle }: LayerProps) {
  const theme = useTheme();
  const { back } = useTones();
  const steps = useKinds(count);
  const push = usePush(i, chosen);
  const on = useLight(i === chosen);
  const shape = useDerivedValue(() => layerPath(bank, step, push.value, middle.value, REACH), [bank, step]);
  const plain = useAnimatedProps(() => ({ d: shape.value }));
  const strong = useAnimatedProps(() => ({ d: shape.value, fillOpacity: clamp(on.value, 0, 1) }));
  return (
    <>
      <AnimatedPath fill={back(steps[i].fill, PALE)} stroke={theme.ground} strokeWidth={2} animatedProps={plain} />
      <AnimatedPath fill={steps[i].fill} animatedProps={strong} />
    </>
  );
}

/** What is left of a colour while another layer is read. */
const PALE = 0.4;

/** The name of a layer at its widest place, if it fits in there. The line passes behind it. */
function Name({ name, i, chosen, count, bank, step, middle }: LayerProps & { name: string }) {
  const { back } = useTones();
  const theme = useTheme();
  const steps = useKinds(count);
  const s = widest(bank, 3);
  const [near, far] = [bank.near[s], bank.far[s]];
  const push = usePush(i, chosen);
  const on = useLight(i === chosen);
  const lit = useAnimatedStyle(() => ({ opacity: clamp(on.value, 0, 1) }));
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: near + push.value * parted(s * step, middle.value, REACH) }, { translateY: s * step - 11 }] }), [near, s, step]);
  if (far - near < name.length * 8 + 14) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.name, { width: far - near }, place]}>
      <View style={{ backgroundColor: back(steps[i].fill, PALE) }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: steps[i].fill }, lit]} />
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.word, { color: i === chosen ? steps[i].ink : theme.ink }]}>{name}</Text>
      </View>
    </Animated.View>
  );
}

function Mark({ y, label, middle }: { y: number; label: string; middle: SharedValue<number> }) {
  const theme = useTheme();
  const fade = useAnimatedStyle(() => ({ opacity: progress(Math.abs(middle.value - 14 - y), 14, 26) }), [y]);
  return (
    <Animated.View pointerEvents="none" style={[styles.mark, { top: y - 9 }, fade]}>
      <Text maxFontSizeMultiplier={1.2} style={[styles.month, { color: theme.quiet }]}>{label}</Text>
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { flexShrink: 0, cursor: 'crosshair' as never, overflow: 'hidden', userSelect: 'none' },
  line: { position: 'absolute', left: 0, top: -0.75, height: 1.5 },
  flag: { position: 'absolute', left: SIDE, top: 0 },
  date: { fontSize: 15, lineHeight: 20, fontWeight: '700', letterSpacing: -0.1 },
  name: { position: 'absolute', left: 0, top: 0, alignItems: 'center' },
  word: { fontSize: 15, lineHeight: 22, fontWeight: '600', letterSpacing: -0.1, paddingHorizontal: 7 },
  mark: { position: 'absolute', left: SIDE },
  month: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
});
