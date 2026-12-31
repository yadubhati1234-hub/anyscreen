import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { interpolateColor, type SharedValue, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, heardAs, lineAt, linePath, ltr, mix, mouse, play, Press, springs, steppedBy, tabular, useEcho, useSteps, useTheme } from '../../foundation';
import { spread } from './spread';

export type Line = { id: string; name: string; values: readonly number[] };

export type LineChartProps = {
  /** What is measured: "Warmest by day, in three cities". */
  label: string;
  /** 1 to 5 lines with equally many values. */
  lines: readonly Line[];
  /** The point that is read, an index into the values. */
  value: number;
  onChange: (index: number) => void;
  /** The line that stands out. */
  lead: string;
  /** A tap on a name. */
  onLead?: (id: string) => void;
  /** The scale, from the foot to the top. */
  min: number;
  max: number;
  /** Values that get a line across. */
  grid?: readonly number[];
  /** One word under each point. */
  marks?: readonly string[];
  /** What a screen reader calls a point: "March". */
  point: (index: number) => string;
  format?: (value: number) => string;
  width: number;
  height: number;
  /** Room for the names on the right. */
  room?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SIDE = 24;
/** Room for the values of the grid, so that no line runs through them. */
const SCALE = 36;
const FOOT = 34;
/** Height of a name with its value. */
const TAG = 46;

/** Several lines with their names at the end. While a finger slides over them, the names climb and sink to the values under it. */
export function LineChart({ label, lines, value, onChange, lead, onLead, min, max, grid = [], marks = [], point, format = String, width, height, room = 116, haptics = true, style }: LineChartProps) {
  const theme = useTheme();
  const count = lines[0].values.length;
  const last = count - 1;
  const start = grid.length ? SIDE + SCALE : SIDE;
  const step = (width - start - room) / last;
  const deep = height - FOOT;
  const yOf = useCallback((v: number) => 8 + ((max - v) / (max - min)) * (deep - 16), [min, max, deep]);
  const drawn = useMemo(() => lines.map((l) => l.values.map(yOf)), [lines, yOf]);

  const at = useSharedValue(value);
  const own = useRef(value);
  const echo = useEcho(value, (to) => {
    own.current = to;
    at.value = withSpring(to, springs.settle);
  });
  const latest = useRef({ onChange, haptics });
  useEffect(() => {
    latest.current = { onChange, haptics };
  });
  const tell = useCallback((i: number) => {
    if (i === own.current) return;
    own.current = i;
    if (latest.current.haptics) play('tick');
    echo(i);
    latest.current.onChange(i);
  }, [echo]);

  const held = useSharedValue(false);
  useAnimatedReaction(
    () => Math.round(at.value),
    (i, was) => {
      if (was !== null && i !== was && held.value) scheduleOnRN(tell, i);
    },
  );
  const read = (x: number) => {
    'worklet';
    held.value = true;
    at.value = withSpring(clamp((x - start) / step, 0, last), springs.track);
  };
  const leave = () => {
    'worklet';
    if (!held.value) return;
    held.value = false;
    const to = clamp(Math.round(at.value), 0, last);
    at.value = withSpring(to, springs.snap);
    scheduleOnRN(tell, to);
  };
  const pan = usePanGesture({ minDistance: 0, onBegin: (e) => read(e.x), onUpdate: (e) => read(e.x), onFinalize: leave });
  const hover = useHoverGesture({ enabled: mouse, onUpdate: (e) => read(e.x), onFinalize: leave });
  const hands = useSimultaneousGestures(pan, hover);

  const heights = useDerivedValue(() => drawn.map((ys) => lineAt(ys, at.value)));
  // The names stand where their numbers belong, also while the finger is between two points.
  const places = useDerivedValue(() => {
    const i = clamp(Math.round(at.value), 0, last);
    return spread(drawn.map((ys) => ys[i]), TAG, TAG / 2, deep - TAG / 2);
  });
  const post = useAnimatedStyle(() => ({ transform: [{ translateX: start + at.value * step }] }));
  // The one that stands out lies over the others.
  const order = lines.map((l, i) => ({ ...l, i })).sort((a, b) => Number(a.id === lead) - Number(b.id === lead));

  return (
    <View style={[{ width, height }, ltr, styles.root, style]}>
      <GestureDetector gesture={mouse ? hands : pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          {...heardAs({ text: `${point(value)}: ${lines.map((l) => `${l.name} ${format(l.values[value])}`).join(', ')}` })}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          {...steppedBy(({ nativeEvent }) => onChange(clamp(value + (nativeEvent.actionName === 'increment' ? 1 : -1), 0, last)))}
          style={{ width: width - room + SIDE, height }}
        >
          {grid.map((v) => (
            <View key={v} pointerEvents="none" style={[styles.across, { top: yOf(v) - 9 }]}>
              <Text maxFontSizeMultiplier={1.2} style={[styles.small, tabular, styles.scale, { color: theme.quiet }]}>{format(v)}</Text>
              <View style={{ height: 1, width: width - room - start, backgroundColor: theme.line }} />
            </View>
          ))}
          <Animated.View pointerEvents="none" style={[styles.post, { height: deep, backgroundColor: theme.ink }, post]} />
          <Svg pointerEvents="none" width={width} height={deep} style={styles.lines}>
            {order.map(({ id, i }) => (
              <Stroke key={id} d={linePath(drawn[i], start, step)} index={i} lead={id === lead} />
            ))}
          </Svg>
          {order.map(({ id, i }) => (
            <Dot key={id} index={i} lead={id === lead} at={at} start={start} step={step} heights={heights} />
          ))}
          {marks.map((word, i) => (
            <Text key={i} maxFontSizeMultiplier={1.2} style={[styles.small, styles.mark, { left: start + i * step - 20, top: deep + 12, color: i === value ? theme.ink : theme.quiet, fontWeight: i === value ? '700' : '500' }]}>{word}</Text>
          ))}
        </View>
      </GestureDetector>
      {lines.map((l, i) => (
        <Tag key={l.id} name={l.name} text={format(l.values[value])} index={i} lead={l.id === lead} places={places} left={width - room + 14} onPress={onLead && (() => onLead(l.id))} />
      ))}
    </View>
  );
}

/** Its colour when others stand out, and the theme's strongest when it does itself. */
function useLook(index: number, lead: boolean) {
  const steps = useSteps(7);
  const on = useSharedValue(lead ? 1 : 0);
  useEffect(() => {
    on.value = withSpring(lead ? 1 : 0, springs.snap);
  }, [lead, on]);
  return { on, strong: steps[0].fill, back: steps[1 + (index % 3)].fill };
}

function Stroke({ d, index, lead }: { d: string; index: number; lead: boolean }) {
  const { on, strong, back } = useLook(index, lead);
  const under = useAnimatedProps(() => ({ strokeWidth: mix(3, 5, on.value) }));
  const over = useAnimatedProps(() => ({ strokeWidth: mix(3, 5, on.value), strokeOpacity: clamp(on.value, 0, 1) }));
  return (
    <>
      <AnimatedPath d={d} fill="none" stroke={back} strokeLinecap="round" strokeLinejoin="round" animatedProps={under} />
      <AnimatedPath d={d} fill="none" stroke={strong} strokeLinecap="round" strokeLinejoin="round" animatedProps={over} />
    </>
  );
}

type DotProps = { index: number; lead: boolean; at: SharedValue<number>; start: number; step: number; heights: SharedValue<number[]> };

function Dot({ index, lead, at, start, step, heights }: DotProps) {
  const theme = useTheme();
  const { on, strong, back } = useLook(index, lead);
  const look = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [back, strong]),
    transform: [{ translateX: start + at.value * step - 9 }, { translateY: heights.value[index] - 9 }, { scale: mix(0.78, 1, on.value) }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.dot, { borderColor: theme.ground }, look]} />;
}

type TagProps = { name: string; text: string; index: number; lead: boolean; places: SharedValue<number[]>; left: number; onPress?: () => void };

function Tag({ name, text, index, lead, places, left, onPress }: TagProps) {
  const theme = useTheme();
  // On its own spring, so that two that change places pass each other instead of jumping.
  const y = useSharedValue(places.value[index] ?? -TAG);
  useAnimatedReaction(
    () => places.value[index],
    (to) => {
      // A line that has just been added has no place yet. Then it goes straight there.
      if (to === undefined) return;
      y.value = y.value < 0 ? to : withSpring(to, springs.track);
    },
  );
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.value - TAG / 2 }] }));
  const ink = lead ? theme.ink : theme.quiet;
  return (
    <Animated.View style={[styles.tag, { left, zIndex: lead ? 1 : 0 }, place]}>
      <Press onPress={onPress} disabled={!onPress} accessibilityLabel={`${name}, ${text}`} accessibilityState={{ selected: lead }} aria-selected={lead} hitSlop={{ right: 24, left: 10 }} style={styles.press}>
        <Text maxFontSizeMultiplier={1.2} style={[styles.value, tabular, { color: ink }]}>{text}</Text>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.small, { color: ink }]}>{name}</Text>
      </Press>
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none' },
  lines: { position: 'absolute', left: 0, top: 0 },
  across: { position: 'absolute', left: SIDE, height: 18, flexDirection: 'row', alignItems: 'center' },
  scale: { width: SCALE },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  post: { position: 'absolute', left: -0.5, top: 0, width: 1, opacity: 0.4 },
  dot: { position: 'absolute', left: 0, top: 0, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  mark: { position: 'absolute', width: 40, textAlign: 'center' },
  tag: { position: 'absolute', top: 0, height: TAG },
  press: { height: TAG, justifyContent: 'center' },
  value: { fontSize: 20, lineHeight: 24, fontWeight: '600', letterSpacing: -0.3 },
});
