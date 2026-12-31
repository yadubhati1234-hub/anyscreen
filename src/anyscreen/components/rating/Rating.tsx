import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type AccessibilityActionEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { between, clamp, heardAs, play, spring, springs, steppedBy, useHover, useStill, useTheme } from '../../foundation';
import { around, begins, edge, gapFor, given, kitePath, onward, POINTS, reached } from './star';

export type RatingProps = {
  /** How many of the five points are given. */
  value: number;
  /** Called on every step a finger passes. Without it the star only shows a rating. */
  onChange?: (value: number) => void;
  /** Called once when the finger lets go. */
  onSettle?: (value: number) => void;
  /** 0.5 allows half points. */
  step?: 1 | 0.5;
  /** What is rated, for screen readers. */
  label: string;
  /** What no points, one point and so on up to five mean. Read out instead of "3 of 5". */
  words?: readonly string[];
  /** Width and height in points, from 16 up. */
  size?: number;
  /** The points that are given. Gold unless you choose. The others are a shade of the page. */
  color?: string;
  /** Shows a rating that can't be changed now, although there is an `onChange`. */
  readOnly?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const ALL = Array.from({ length: POINTS }, (_, i) => i);
/** Milliseconds between two points that come out one after the other. */
const APART = 48;
/** A point comes out a little too far, and goes back in without a bounce. */
const OUT = spring(0.34, 0.52);
const IN = spring(0.24, 1);
/** The whole star turns by one point when it is full. */
const TURNS = spring(0.8, 0.58);
/** A finger slides so much of the star's width for one point. */
const SLIDE = 1 / 6;

/** One star made of its five points. Three out of five is a star with two points missing. */
export function Rating({ size = 160, color, onChange, readOnly = !onChange, words, step = 1, value, label, style, ...rest }: RatingProps) {
  const theme = useTheme();
  // Gold, as stars are everywhere.
  const solid = color ?? '#f5a623';
  const pale = between(theme.ground, theme.ink, theme.dark ? 0.16 : 0.1);
  const said = { min: 0, max: POINTS, now: value, text: words?.[Math.round(value)] ?? `${value} of ${POINTS}` };
  if (readOnly || !onChange) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={`${label}, ${said.text}`} style={style}>
        <Svg width={size} height={size}>
          {ALL.map((i) => (given(value, i) < 1 ? <Path key={i} d={kitePath(i, size)} fill={pale} /> : null))}
          {ALL.map((i) => (given(value, i) > 0 ? <Path key={i} d={kitePath(i, size, given(value, i))} fill={solid} /> : null))}
        </Svg>
      </View>
    );
  }
  return <Live {...{ size, solid, pale, onChange, step, value, label, said, style }} {...rest} />;
}

type LiveProps = Required<Pick<RatingProps, 'size' | 'step' | 'value' | 'label'>> &
  Pick<RatingProps, 'onSettle' | 'haptics' | 'style'> & {
    onChange: (value: number) => void;
    solid: string;
    pale: string;
    said: { min: number; max: number; now: number; text: string };
  };

function Live({ value, onChange, onSettle, step, size, solid, pale, label, said, haptics = true, style }: LiveProps) {
  const calm = useReducedMotion();
  const [shown, setShown] = useState(value);
  const reported = useRef(value);
  /** The rating before this one, so that points come out and go in in their order. */
  const was = useRef(value);
  const turn = useSharedValue(0);
  const last = useSharedValue(value);
  useLayoutEffect(() => {
    if (value === reported.current) return;
    reported.current = last.value = value;
    setShown(value);
  }, [value, last]);

  useEffect(() => {
    const before = was.current;
    was.current = shown;
    if (shown === before || calm) return;
    if (shown === POINTS) {
      const after = Math.ceil(POINTS - before) * APART + 120;
      turn.value = withDelay(
        after,
        withSpring(1, TURNS, (done) => {
          if (done) turn.value = 0;
        }),
      );
      if (haptics) {
        const timer = setTimeout(() => play('confirm'), after);
        return () => clearTimeout(timer);
      }
    } else if (before === POINTS && turn.value) {
      // A full star looks the same one point further, so it can go on from there to where it began.
      turn.value = turn.value > 0.5 ? turn.value - 1 : turn.value;
      turn.value = withSpring(0, springs.snap);
    }
  }, [shown, calm, haptics, turn]);

  const change = (next: number) => {
    if (next === reported.current) return;
    reported.current = next;
    setShown(next);
    onChange(next);
  };
  const settle = () => onSettle?.(reported.current);

  /** 0 a finger is down and hasn't moved, 1 it goes round, 2 it slides sideways, -1 there is none. */
  const way = useSharedValue(-1);
  const turns = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0, value: 0 });
  const pass = (next: number) => {
    'worklet';
    if (next === last.value) return;
    last.value = next;
    scheduleOnRN(change, next);
  };
  const still = useStill(() => way.value >= 0);
  const pan = usePanGesture({
    minDistance: 0,
    // @ts-expect-error Missing from the types: only on the star itself a finger keeps the page from scrolling.
    touchAction: 'pan-y',
    onTouchesDown: (e) => {
      'worklet';
      const { x, y } = e.changedTouches[0];
      const place = around(x, y, size);
      if (Math.hypot(x - size / 2, y - size / 2) > edge(place, size) + 12) return GestureStateManager.fail(e.handlerTag);
      way.value = 0;
      turns.value = place;
      from.value = { x: x - size / 2, y: y - size / 2, value: last.value };
    },
    onUpdate: (e) => {
      'worklet';
      const [dx, dy] = [e.translationX, e.translationY];
      if (way.value === 0) {
        if (Math.hypot(dx, dy) < 8) return;
        const { x, y } = from.value;
        const out = Math.hypot(x, y);
        const along = Math.abs(dy * x - dx * y) / Math.max(1, out);
        way.value = out > size * 0.2 && along >= Math.abs(dx) - 0.6 ? 1 : 2;
      }
      if (way.value === 1) {
        turns.value += onward(((turns.value % POINTS) + POINTS) % POINTS, around(e.x, e.y, size));
        pass(reached(turns.value, step));
      } else pass(clamp(Math.round((from.value.value + dx / (size * SLIDE)) / step) * step, 0, POINTS));
    },
    onFinalize: () => {
      'worklet';
      if (way.value === 0) {
        const { x, y } = from.value;
        const half = step < 1 && Math.hypot(x, y) < edge(turns.value, size) * 0.5;
        const next = Math.floor(turns.value) + (half ? 0.5 : 1);
        // The only point that is out goes back in when it is tapped again.
        pass(next === last.value && next <= 1 ? 0 : next);
      }
      if (way.value >= 0) scheduleOnRN(settle);
      way.value = -1;
    },
  });
  const act = (e: AccessibilityActionEvent) => {
    const next = clamp(reported.current + (e.nativeEvent.actionName === 'increment' ? step : -step), 0, POINTS);
    last.value = next;
    change(next);
    settle();
  };
  const { over, hover } = useHover();
  const whole = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * (360 / POINTS)}deg` }, { scale: 1 + 0.03 * over.value }] }));
  return (
    <GestureDetector gesture={pan}>
      <View
        ref={still}
        {...hover}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs(said)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy(act)}
        style={[{ width: size, height: size, cursor: 'pointer' }, style]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, whole]}>
          <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
            {ALL.map((i) => (
              <Path key={i} d={kitePath(i, size)} fill={pale} />
            ))}
          </Svg>
          {ALL.map((i) => (
            <Kite key={i} i={i} value={shown} was={was} size={size} fill={solid} calm={calm} haptics={haptics} />
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

type KiteProps = { i: number; value: number; was: RefObject<number>; size: number; fill: string; calm: boolean; haptics: boolean };

/** One solid point. It comes out of the middle and goes back in there. */
function Kite({ i, value, was, size, fill, calm, haptics }: KiteProps) {
  const to = given(value, i);
  const out = useSharedValue(to);
  useEffect(() => {
    if (to === given(was.current, i)) return;
    // The next one waits for the one before: outwards from the first, inwards from the last.
    const turn = value > was.current ? i - Math.floor(was.current) : Math.ceil(was.current) - 1 - i;
    const wait = calm ? 0 : Math.max(0, turn) * APART;
    out.value = calm ? to : withDelay(wait, withSpring(to, value > was.current ? OUT : IN));
    if (!haptics) return;
    const timer = setTimeout(() => play('tick'), wait);
    return () => clearTimeout(timer);
  }, [to, value, i, was, calm, haptics, out]);
  // It grows from its own inner corner, so that the space to its neighbours stays.
  const [turned, corner] = [(i * 2 * Math.PI) / POINTS, begins(gapFor(size))];
  const [x, y] = [Math.sin(turned) * corner, -Math.cos(turned) * corner];
  const grown = useAnimatedStyle(() => {
    const share = Math.max(0.01, out.value);
    return { opacity: out.value > 0.01 ? 1 : 0, transform: [{ translateX: x * (1 - share) }, { translateY: y * (1 - share) }, { scale: share }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, grown]}>
      <Svg width={size} height={size}>
        <Path d={kitePath(i, size)} fill={fill} />
      </Svg>
    </Animated.View>
  );
}
