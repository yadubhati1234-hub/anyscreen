import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import { type AccessibilityActionEvent, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, fling, heardAs, ltr, mod, play, progress, spring, springs, steppedBy, useHoverOn, useKinds, useRoom } from '../../foundation';
import { clearOf, depthIn, indexAt, piece, shortest, type Span, spansOf } from './ring';

export type Slice = { id: string; label: string; value: number };

export type DonutChartProps = {
  /** What the whole is: "Electricity in November". */
  label: string;
  /** In the order they go round. The strongest colours come first, so begin with the largest. */
  slices: readonly Slice[];
  /** The one at the top of the ring. */
  selected: string;
  onSelect: (id: string) => void;
  /** How a value is read out: "118 kWh". */
  format?: (value: number) => string;
  /** Width and height. It may be wider than the screen, and run off both sides. */
  size?: number;
  /** From the inner to the outer edge. */
  thickness?: number;
  /** In the middle of the ring. Say there what the slice at the top stands for. */
  children?: ReactNode;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** It is a heavy ring: it takes most of a second to stop. */
const COAST = 0.9;
const GAP = 4;
const CORNER = 9;
/** How far the slice at the top reaches out. */
const LIFT = 13;
/** Light goes over to the next slice within this much of the border, in radians. */
const SOFT = 0.05;
/** Half a name, and a little air. */
const NAME = 35;
/** Radians between the top and the closest border once it has stopped. */
const CLEAR = 0.12;

/** The parts of a whole, as a ring that is turned by hand. The slice that comes to the top reaches out. */
export function DonutChart({ label, slices, selected, onSelect, format = String, size = 320, thickness = size * 0.19, children, haptics = true, style }: DonutChartProps) {
  const kinds = useKinds(slices.length);
  const shares = slices.map((s) => s.value).join();
  const spans = useMemo(() => spansOf(shares.split(',').map(Number)), [shares]);
  const outer = size / 2 - LIFT;
  const inner = outer - thickness;
  const chosen = Math.max(0, slices.findIndex((s) => s.id === selected));

  /** The place on the ring that is at the top. The ring itself is turned the other way by as much. */
  const at = useSharedValue((spans[chosen].from + spans[chosen].to) / 2);
  const held = useRef(chosen);
  const latest = useRef({ slices, onSelect, haptics });
  useEffect(() => {
    latest.current = { slices, onSelect, haptics };
  });
  const tell = useCallback((i: number) => {
    if (i === held.current || !latest.current.slices[i]) return;
    held.current = i;
    if (latest.current.haptics) play('tick');
    latest.current.onSelect(latest.current.slices[i].id);
  }, []);
  // Chosen from outside, it turns there by itself, to the middle of the slice.
  useEffect(() => {
    if (held.current === chosen) return;
    held.current = chosen;
    at.value = withSpring(shortest(at.value, (spans[chosen].from + spans[chosen].to) / 2), TURN);
  }, [chosen, spans, at]);

  const busy = useSharedValue(false);
  useAnimatedReaction(
    () => (busy.value ? indexAt(at.value, spans) : -1),
    (now, was) => {
      if (now >= 0 && now !== was) scheduleOnRN(tell, now);
    },
    [spans],
  );

  const middle = size / 2;
  // On a ring that is wider than the screen, the names keep to the part that can be seen.
  const reach = Math.min(size, useRoom(true).width) / 2 - NAME;
  const last = useSharedValue({ x: 0, y: 0 });
  /** Radians that a movement along (dx, dy) turns the ring by, for a finger at (x, y). */
  const turned = (x: number, y: number, dx: number, dy: number) => {
    'worklet';
    const [px, py] = [x - middle, y - middle];
    // Close to the centre a small movement would be half a turn.
    return (px * dy - py * dx) / Math.max(px * px + py * py, inner * inner);
  };
  const rest = (speed: number) => {
    'worklet';
    // As far as a spring this slow can carry the throw without first speeding up.
    const to = clearOf(at.value + (speed * COAST) / Math.PI, spans, CLEAR);
    at.value = fling(to, { ...TURN, velocity: speed });
  };
  const pan = usePanGesture({
    minDistance: 4,
    onBegin: (e) => {
      cancelAnimation(at);
      last.value = { x: e.x, y: e.y };
    },
    onActivate: (e) => {
      busy.value = true;
      last.value = { x: e.x, y: e.y };
    },
    onUpdate: (e) => {
      at.value -= turned(e.x, e.y, e.x - last.value.x, e.y - last.value.y);
      last.value = { x: e.x, y: e.y };
    },
    onDeactivate: (e) => rest(e.canceled ? 0 : -turned(e.x, e.y, e.velocityX, e.velocityY)),
    // A finger that only held it for a moment, and didn't turn it.
    onFinalize: (e) => {
      if (e.canceled) rest(0);
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      const [x, y] = [e.x - middle, e.y - middle];
      const far = Math.hypot(x, y);
      if (e.canceled || far < inner - 12 || far > middle + 12) return;
      const { from, to } = spans[indexAt(at.value + Math.atan2(x, -y), spans)];
      busy.value = true;
      at.value = withSpring(shortest(at.value, (from + to) / 2), TURN);
    },
  });
  const hands = useExclusiveGestures(pan, tap);
  const { at: near, hover } = useHoverOn((x, y) => {
    const far = Math.hypot(x - middle, y - middle);
    return far < inner || far > middle ? -1 : indexAt(at.value + Math.atan2(x - middle, middle - y), spans);
  });

  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${-at.value}rad` }] }));
  const act = (e: AccessibilityActionEvent) => onSelect(slices[mod(chosen + (e.nativeEvent.actionName === 'increment' ? 1 : -1), slices.length)].id);

  return (
    <GestureDetector gesture={hands}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ text: `${slices[chosen].label}, ${format(slices[chosen].value)}` })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy(act)}
        {...hover}
        style={[{ width: size, height: size }, ltr, styles.root, style]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, ring]}>
          <Svg width={size} height={size}>
            {spans.map((span, i) => (
              <Piece key={slices[i].id} index={i} near={near} at={at} span={span} centre={middle} inner={inner} outer={outer} fill={kinds[i].fill} />
            ))}
          </Svg>
        </Animated.View>
        {spans.map((span, i) => (
          <Name key={slices[i].id} at={at} span={span} centre={middle} radius={(inner + outer) / 2} reach={reach} text={slices[i].label} ink={kinds[i].ink} />
        ))}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.middle]}>
          {children}
        </View>
      </View>
    </GestureDetector>
  );
}

type PieceProps = { index: number; /** The slice under the mouse. */ near: SharedValue<number>; at: SharedValue<number>; span: Span; centre: number; inner: number; outer: number; fill: string };

function Piece({ index, near, at, span, centre, inner, outer, fill }: PieceProps) {
  const nudge = useDerivedValue(() => withSpring(near.value === index ? 0.4 : 0, springs.snap));
  const lit = useDerivedValue(() => Math.max(nudge.value, progress(depthIn(at.value, span), -SOFT, SOFT)));
  const shape = useDerivedValue(() => piece(centre, inner, outer + LIFT * lit.value, span, GAP, CORNER));
  const drawn = useAnimatedProps(() => ({ d: shape.value }));
  return <AnimatedPath fill={fill} animatedProps={drawn} />;
}

type NameProps = {
  at: SharedValue<number>;
  span: Span;
  centre: number;
  radius: number;
  /** The furthest it goes to either side. */
  reach: number;
  text: string;
  ink: string;
};

/** Goes round with its slice, but stays upright, and on the screen. */
function Name({ at, span, centre, radius, reach, text, ink }: NameProps) {
  const middle = (span.from + span.to) / 2;
  const place = useAnimatedStyle(() => {
    const a = middle - at.value;
    return { transform: [{ translateX: clamp(radius * Math.sin(a), -reach, reach) }, { translateY: -radius * Math.cos(a) }] };
  });
  // Too narrow for a word. It is told in the middle once it is at the top.
  if ((span.to - span.from) * radius < Math.max(40, text.length * 7.8 + 8)) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.name, { left: centre - 50, top: centre - 12 }, place]}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.word, { color: ink }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TURN = spring(COAST, 1);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none', cursor: 'pointer' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  name: { position: 'absolute', width: 100, height: 24, alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: -0.1 },
});
