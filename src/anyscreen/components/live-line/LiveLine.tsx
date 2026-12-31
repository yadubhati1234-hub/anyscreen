import { useCallback, useEffect, useRef } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, Fade, ltr, mouse, play, resample, spring, tabular, useFadeId, useSteps, useTheme } from '../../foundation';
import { follow, lookBack, spanOf, type Trace, write } from './pen';

export type LiveLineProps = {
  /** What is measured: "Wind". */
  label: string;
  /** The latest value. Give it a new one whenever you have one, evenly or not. */
  value: number;
  /** What came before it appeared, evenly spread over the time that is shown. */
  history?: readonly number[];
  /** How much time fits on the line. */
  seconds?: number;
  /** The scale never shows less than this from top to bottom, so that a calm line looks calm. */
  least?: number;
  /** Values on the right, at round places. */
  marks?: readonly number[];
  format?: (value: number) => string;
  /** While a finger looks back: the value there, and how many seconds ago it was. Then null. */
  onLook?: (look: { value: number; ago: number } | null) => void;
  width: number;
  height: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** The pen writes this many points on the width of the line. */
const POINTS = 130;
/** The pen needs this share of the time that is shown to get to a new value. Faster, and every value would be a step in the line. */
const REACH = 0.014;
/** Room on the right of the pen. */
const AHEAD = 76;
/** After looking back, time runs on to the present. */
const CATCH_UP = spring(0.7, 1);
/** How fast the scale adapts, per second. */
const ADAPT = 5;

/** A line drawn by a pen while the paper runs on. It adapts its scale softly, and a finger on it stops the paper to look back. */
export function LiveLine({ label, value, history = [], seconds = 60, least = 1, marks = [], format = String, onLook, width, height, haptics = true, style }: LiveLineProps) {
  const theme = useTheme();
  const [strong] = useSteps(4);
  const fade = useFadeId();
  const right = width - AHEAD;
  const every = seconds / POINTS;

  const target = useSharedValue(value);
  useEffect(() => {
    target.value = value;
  }, [value, target]);

  const start = history.length > 1 ? resample(history, POINTS + 1) : [value];
  /** Where the pen is, and how fast it moves. */
  const pen = useSharedValue({ y: start[start.length - 1], speed: 0 });
  const trace = useSharedValue<Trace>({ ys: start, at: 0 });
  const now = useSharedValue(0);
  const range = useSharedValue(spanOf(start, POINTS, value, least));
  /** Seconds that the paper is behind the present. */
  const behind = useSharedValue(0);
  const held = useSharedValue(false);
  const finger = useSharedValue(0);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    // Coming back from the background, a frame can be an hour long.
    const long = (timeSincePreviousFrame ?? 16) / 1000;
    const [y, speed] = follow(pen.value.y, pen.value.speed, target.value, Math.min(0.05, long), seconds * REACH);
    const time = now.value + long;
    pen.value = { y, speed };
    trace.modify((old) => {
      'worklet';
      write(old, y, time, every, POINTS * 2);
      return old;
    }, false);
    if (held.value) behind.value = Math.min(seconds, behind.value + long);
    const [low, high] = spanOf(trace.value.ys, POINTS + Math.ceil(behind.value / every), y, least);
    const soft = 1 - Math.exp(-ADAPT * Math.min(0.05, long));
    range.value = [range.value[0] + (low - range.value[0]) * soft, range.value[1] + (high - range.value[1]) * soft];
    now.value = time;
  });

  const drawn = useDerivedValue(() => {
    const [low, high] = range.value;
    const y = (v: number) => (height - 1 - ((v - low) / (high - low)) * (height - 12)).toFixed(1);
    const x = (ago: number) => (right - ((ago - behind.value) / seconds) * right).toFixed(1);
    const { ys, at: last } = trace.value;
    let line = '';
    for (let i = 0; i < ys.length; i++) {
      const ago = now.value - last + (ys.length - 1 - i) * every;
      if (ago - behind.value > seconds + every * 2 || ago < behind.value) continue;
      line += `${line ? 'L' : 'M'}${x(ago)} ${y(ys[i])}`;
    }
    const tip = lookBack(trace.value, pen.value.y, now.value, behind.value, every);
    return { line: `${line || `M0 ${y(tip)}`}L${right} ${y(tip)}`, tip: Number(y(tip)) };
  });
  const line = useAnimatedProps(() => ({ d: drawn.value.line }));
  const area = useAnimatedProps(() => ({ d: `${drawn.value.line}V${height + 2}H${drawn.value.line.slice(1).split(' ')[0]}Z` }));
  const tip = useAnimatedStyle(() => ({ transform: [{ translateY: drawn.value.tip - 9 }] }));

  /** Seconds before now that lie under the finger. */
  const ago = useDerivedValue(() => behind.value + clamp((right - finger.value) / right, 0, 1) * seconds);
  const seen = useDerivedValue(() => lookBack(trace.value, pen.value.y, now.value, ago.value, every));
  const post = useAnimatedStyle(() => {
    const [low, high] = range.value;
    const y = height - 1 - ((seen.value - low) / (high - low)) * (height - 12);
    return { opacity: held.value ? 1 : 0, transform: [{ translateX: clamp(finger.value, 0, right) }, { translateY: y }] };
  });

  const latest = useRef(onLook);
  useEffect(() => {
    latest.current = onLook;
  });
  const tell = useCallback((v: number | null, when: number) => latest.current?.(v === null ? null : { value: v, ago: when }), []);
  useAnimatedReaction(
    () => (held.value ? { v: seen.value, ago: Math.round(ago.value) } : null),
    (look, was) => {
      if (!look && !was) return;
      if (!look) scheduleOnRN(tell, null, 0);
      else if (look.v !== was?.v || look.ago !== was.ago) scheduleOnRN(tell, look.v, look.ago);
    },
  );

  const hold = (x: number) => {
    'worklet';
    finger.value = x;
    if (held.value) return;
    held.value = true;
    if (haptics) scheduleOnRN(play, 'grab');
  };
  const letGo = () => {
    'worklet';
    if (!held.value) return;
    held.value = false;
    behind.value = withSpring(0, CATCH_UP);
  };
  const pan = usePanGesture({ minDistance: 0, onBegin: (e) => hold(e.x), onUpdate: (e) => hold(e.x), onFinalize: letGo });
  const hover = useHoverGesture({ enabled: mouse, onUpdate: (e) => hold(e.x), onFinalize: letGo });
  const hands = useSimultaneousGestures(pan, hover);

  return (
    <GestureDetector gesture={mouse ? hands : pan}>
      <View accessible accessibilityLabel={label} accessibilityValue={{ text: format(value) }} style={[{ width, height }, ltr, styles.root, style]}>
        {marks.map((mark) => (
          <Mark key={mark} at={mark} text={format(mark)} range={range} height={height} width={width} line={theme.line} ink={theme.quiet} />
        ))}
        <Svg width={right} height={height}>
          <Fade id={fade} color={strong.fill} />
          <AnimatedPath fill={`url(#${fade})`} animatedProps={area} />
          <AnimatedPath fill="none" stroke={strong.fill} strokeWidth={4} strokeLinejoin="round" animatedProps={line} />
        </Svg>
        <Animated.View pointerEvents="none" style={[styles.tip, { left: right - 9, backgroundColor: strong.fill, borderColor: theme.ground }, tip]} />
        <Animated.View pointerEvents="none" style={[styles.post, post]}>
          <View style={[styles.stem, { height, backgroundColor: theme.ink }]} />
          <View style={[styles.dot, { backgroundColor: theme.ground, borderColor: theme.ink }]} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

type MarkProps = { at: number; text: string; range: SharedValue<number[]>; height: number; width: number; line: string; ink: string };

function Mark({ at, text, range, height, width, line, ink }: MarkProps) {
  const place = useAnimatedStyle(() => {
    const share = (at - range.value[0]) / (range.value[1] - range.value[0]);
    // It leaves before it would be cut in half by the edge.
    return { opacity: clamp(Math.min(share, 1 - share) * 14, 0, 1), transform: [{ translateY: height - 1 - share * (height - 12) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.mark, { width }, place]}>
      <View style={{ height: 1, backgroundColor: line }} />
      <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.word, tabular, { color: ink }]}>{text}</Animated.Text>
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { overflow: 'hidden', userSelect: 'none' },
  tip: { position: 'absolute', top: 0, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  post: { position: 'absolute', left: -7, top: 0, width: 14, alignItems: 'center' },
  stem: { position: 'absolute', top: 0, width: 1, opacity: 0.5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, marginTop: -7 },
  mark: { position: 'absolute', left: 0, top: 0 },
  word: { position: 'absolute', right: 24, bottom: 3, fontSize: 13, lineHeight: 18 },
});
