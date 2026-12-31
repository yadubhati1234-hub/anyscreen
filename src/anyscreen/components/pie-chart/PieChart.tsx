import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { ltr, play, progress, rubber, springs, type Step, tabular, useHoverOn, useKinds, useTheme } from '../../foundation';
import { type Cut, cut, outline, sliceAt } from './cut';

export type Slice = { id: string; name: string; value: number };

export type PieChartProps = {
  /** What is divided: "Who cooked in November". */
  label: string;
  /** 1 to 6 parts of a whole. They go round from the top in this order, so start with the largest. */
  slices: readonly Slice[];
  /** The one that is pushed out a little. */
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** Written on a slice under its name. */
  format?: (value: number) => string;
  /** Width and height, with the room that a slice needs to come out. */
  size: number;
  /** Slices can be pulled out. Turn it off on a page that scrolls, and they only answer to a tap. */
  pull?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Room around the pie, and how far the chosen slice stands out. */
const ROOM = 22;
const OUT = 16;
/** Half of the cut between two slices and the rounding of their corners. */
const MARGIN = 5;
const CUT = 3;
/** A slice comes out this far, as a share of the radius, before it gets hard to pull. */
const FAR = 0.7;

/** A pie whose slices can be pulled out. What each one makes of the whole is written on the plate, where it was. */
export function PieChart({ label, slices, selected, onSelect, format = String, size, pull = true, haptics = true, style }: PieChartProps) {
  const theme = useTheme();
  const steps = useKinds(slices.length);
  const middle = size / 2;
  const radius = middle - ROOM;
  const cuts = useMemo(() => cut(slices.map((s) => s.value)), [slices]);
  const held = useSharedValue(-1);
  /** How far the finger has moved in the slice's own direction, and how fast it was at the end. */
  const drawn = useSharedValue({ by: 0, speed: 0 });

  const latest = useRef({ slices, selected, onSelect, haptics });
  useEffect(() => {
    latest.current = { slices, selected, onSelect, haptics };
  });
  const choose = useCallback((i: number, toggle: boolean) => {
    const now = latest.current;
    const id = now.slices[i]?.id ?? null;
    if (toggle) now.onSelect(id === now.selected ? null : id);
    else if (id !== now.selected) now.onSelect(id);
  }, []);
  const grab = useCallback(() => {
    if (latest.current.haptics) play('grab');
  }, []);

  const drag = usePanGesture({
    enabled: pull,
    minDistance: 3,
    onActivate: (e) => {
      const i = sliceAt(cuts, e.x - e.translationX - middle, e.y - e.translationY - middle, radius + OUT);
      if (i < 0) return;
      drawn.value = { by: 0, speed: 0 };
      held.value = i;
      scheduleOnRN(grab);
      scheduleOnRN(choose, i, false);
    },
    onUpdate: (e) => {
      if (held.value < 0) return;
      const { way } = cuts[held.value];
      drawn.value = { by: e.translationX * way.x + e.translationY * way.y, speed: 0 };
    },
    onDeactivate: (e) => {
      if (held.value < 0) return;
      const { way } = cuts[held.value];
      drawn.value = { by: drawn.value.by, speed: e.velocityX * way.x + e.velocityY * way.y };
    },
    onFinalize: () => {
      held.value = -1;
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      if (!e.canceled) scheduleOnRN(choose, sliceAt(cuts, e.x - middle, e.y - middle, radius + OUT), true);
    },
  });
  const hands = useExclusiveGestures(drag, tap);
  const { at: near, hover } = useHoverOn((x, y) => sliceAt(cuts, x - middle, y - middle, radius + OUT));

  return (
    <GestureDetector gesture={hands}>
      <View accessibilityLabel={label} {...hover} style={[{ width: size, height: size }, ltr, styles.root, style]}>
        <View style={[styles.plate, { left: ROOM, top: ROOM, width: radius * 2, height: radius * 2, borderRadius: radius, backgroundColor: theme.well }]} />
        {cuts.map((c, i) => (
          <Piece key={slices[i].id} index={i} cut={c} slice={slices[i]} text={format(slices[i].value)} step={steps[i]} selected={slices[i].id === selected} {...{ held, near, drawn, size, radius }} onPress={() => choose(i, true)} />
        ))}
      </View>
    </GestureDetector>
  );
}

type PieceProps = {
  index: number;
  cut: Cut;
  slice: Slice;
  text: string;
  step: Step;
  selected: boolean;
  /** The slice in the hand, and how far the hand has moved outwards. */
  held: SharedValue<number>;
  /** The slice under the mouse. */
  near: SharedValue<number>;
  drawn: SharedValue<{ by: number; speed: number }>;
  size: number;
  radius: number;
  onPress: () => void;
};

function Piece({ index, cut: c, slice, text, step, selected, held, near, drawn, size, radius, onPress }: PieceProps) {
  const theme = useTheme();
  const middle = size / 2;
  const rest = useSharedValue(selected ? OUT : 0);
  const far = useSharedValue(selected ? OUT : 0);
  const from = useSharedValue(0);
  useEffect(() => {
    rest.value = selected ? OUT : 0;
    if (held.value !== index) far.value = withSpring(rest.value, springs.settle);
  }, [selected, rest, far, held, index]);
  useAnimatedReaction(
    () => ({ mine: held.value === index, ...drawn.value }),
    (now, was) => {
      if (now.mine) {
        if (!was?.mine) {
          cancelAnimation(far);
          from.value = far.value;
        }
        // Out it comes easily. Pushed towards the middle, it hardly gives.
        far.value = rubber(from.value + now.by, 0, radius * FAR, 60);
      } else if (was?.mine) far.value = withSpring(rest.value, { ...springs.settle, velocity: now.speed });
    },
    [index, radius],
  );
  const nudge = useDerivedValue(() => withSpring(near.value === index && far.value < OUT / 2 ? OUT * 0.4 : 0, springs.snap));
  const place = useAnimatedStyle(() => {
    const out = far.value + nudge.value;
    return { transform: [{ translateX: c.way.x * out }, { translateY: c.way.y * out }] };
  });
  // What it makes of the whole lies under it, as near to the middle as it is wide enough, because the plate shows first there.
  // It comes with the pull, so that no half figure looks out beside a slice at rest.
  const deep = c.share < 0.5 ? Math.min(0.6 * radius, Math.max(0.32 * radius, 34 / Math.tan(c.share * Math.PI))) : 0.3 * radius;
  const bare = useAnimatedStyle(() => ({ opacity: progress(far.value, OUT * 1.5, deep + 18) }));
  // Words stand where the slice is wide enough for them.
  const along = c.share > 0.5 ? 0.42 : 0.62;
  const wide = c.share >= 0.5 ? radius : 2 * along * radius * Math.tan(c.share * Math.PI);
  return (
    <>
      {c.share * radius > 14 ? (
        <Animated.Text importantForAccessibility="no" aria-hidden maxFontSizeMultiplier={1.2} style={[styles.share, tabular, { left: middle + c.way.x * deep - 40, top: middle + c.way.y * deep - 18, color: theme.ink }, bare]}>
          {`${Math.round(c.share * 100)}%`}
        </Animated.Text>
      ) : null}
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${slice.name}, ${text}, ${Math.round(c.share * 100)}%`}
        accessibilityState={{ selected }}
        aria-selected={selected}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onPress}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { zIndex: selected ? 1 : 0 }, place]}
      >
        <Svg width={size} height={size}>
          <Path d={outline(c, middle, radius, MARGIN)} fill={step.fill} stroke={step.fill} strokeWidth={MARGIN * 2 - CUT} strokeLinejoin="round" />
        </Svg>
        {wide > slice.name.length * 8 ? (
          <View style={[styles.words, { left: middle + c.way.x * radius * along - 60, top: middle + c.way.y * radius * along - 24 }]}>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.name, { color: step.ink }]}>{slice.name}</Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.value, tabular, { color: step.ink }]}>{text}</Text>
          </View>
        ) : null}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none', cursor: 'pointer' },
  plate: { position: 'absolute' },
  share: { position: 'absolute', width: 80, textAlign: 'center', fontSize: 26, lineHeight: 36, fontWeight: '600', letterSpacing: -0.6 },
  words: { position: 'absolute', width: 120, height: 48, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '500', letterSpacing: -0.1 },
  value: { fontSize: 22, lineHeight: 27, fontWeight: '600', letterSpacing: -0.4 },
});
