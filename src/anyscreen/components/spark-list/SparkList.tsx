import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, Fade, lineAt, linePath, ltr, mix, mouse, play, Press, progress, spring, tabular, useFadeId, useSteps, useTheme } from '../../foundation';

export type Spark = {
  id: string;
  label: string;
  /** Under the name, small. */
  detail?: string;
  values: readonly number[];
  /** The latest value as it should read: "21.4°". */
  text: string;
};

export type SparkListProps = {
  sparks: readonly Spark[];
  /** The one that is open. */
  open: string | null;
  onOpen: (id: string | null) => void;
  /** While a finger is on the open line: which of its values it is on. Then null. */
  onRead?: (reading: { id: string; index: number } | null) => void;
  /** The smallest difference that fills the height of a line, so that a value that hardly moves looks like it. */
  least?: number;
  /** Words under the open line, each at its place from 0 to 1. */
  marks?: readonly { at: number; label: string }[];
  width: number;
  /** Height of a row. */
  row?: number;
  /** Height of the line when it is open. */
  tall?: number;
  /** Shown instead of `text` in the open row, for what the finger is on. */
  reading?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const UNFOLD = spring(0.5, 0.88);
const SIDE = 24;
/** The small line in a row. */
const SMALL = { width: 92, height: 34, right: 112 };

/** Rows with a small line each. Tap one and its line grows, in one movement, into a chart that can be read with a finger. */
export function SparkList({ sparks, open, onOpen, onRead, least = 0, marks = [], width, row = 76, tall = 190, reading, haptics = true, style }: SparkListProps) {
  const theme = useTheme();
  // Which row is open, and for each of them how far.
  const opened = sparks.map((s) => s.id === open);
  const extra = tall + 44;
  const height = useSharedValue(open ? extra : 0);
  useEffect(() => {
    height.value = withSpring(open ? extra : 0, UNFOLD);
  }, [open, extra, height]);
  const room = useAnimatedStyle(() => ({ height: sparks.length * row + height.value }));
  const at = opened.indexOf(true);
  return (
    <Animated.View style={[{ width }, ltr, room, style]}>
      {sparks.map((spark, i) => (
        <Row
          key={spark.id}
          spark={spark}
          open={opened[i]}
          top={i * row + (at >= 0 && i > at ? extra : 0)}
          first={i === 0}
          {...{ width, row, tall, least, marks, haptics, onRead, theme }}
          text={opened[i] && reading ? reading : spark.text}
          onPress={() => onOpen(opened[i] ? null : spark.id)}
        />
      ))}
    </Animated.View>
  );
}

type RowProps = Pick<SparkListProps, 'onRead' | 'width'> & {
  spark: Spark;
  open: boolean;
  top: number;
  first: boolean;
  row: number;
  tall: number;
  least: number;
  marks: readonly { at: number; label: string }[];
  haptics: boolean;
  text: string;
  theme: ReturnType<typeof useTheme>;
  onPress: () => void;
};

function Row({ spark, open, top, first, row, tall, least, marks, haptics, onRead, text, width, theme, onPress }: RowProps) {
  const [strong] = useSteps(1);
  const fade = useFadeId();
  const y = useSharedValue(top);
  const t = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    y.value = withSpring(top, UNFOLD);
  }, [top, y]);
  useEffect(() => {
    t.value = withSpring(open ? 1 : 0, UNFOLD);
  }, [open, t]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  // The values between 0 (highest) and 1, so that the line only has to be stretched.
  const shares = useMemo(() => {
    const [low, high] = [Math.min(...spark.values), Math.max(...spark.values)];
    const span = Math.max(high - low, least) || 1;
    return spark.values.map((v) => 0.5 + ((high + low) / 2 - v) / span);
  }, [spark.values, least]);
  const count = shares.length;
  /** Where the line is: in its row, or over the whole width below it. */
  const box = useDerivedValue(() => ({
    x: mix(width - SMALL.right - SMALL.width, 0, t.value),
    y: mix((row - SMALL.height) / 2, row + 12, t.value),
    w: mix(SMALL.width, width, t.value),
    h: mix(SMALL.height, tall - 24, t.value),
  }));
  const drawn = useDerivedValue(() => {
    const { x, y: down, w, h } = box.value;
    return { x, w, down, h, d: linePath(shares.map((s) => down + s * h), x, w / (count - 1)) };
  });
  const line = useAnimatedProps(() => ({ d: drawn.value.d, strokeWidth: mix(2, 4, t.value) }));
  const area = useAnimatedProps(() => ({ d: `${drawn.value.d}V${row + tall}H${drawn.value.x}Z`, fillOpacity: progress(t.value, 0.35, 1) }));

  const finger = useSharedValue(-1);
  const index = useDerivedValue(() => (finger.value < 0 ? -1 : clamp(Math.round((finger.value / width) * (count - 1)), 0, count - 1)));
  const latest = useRef({ onRead, haptics });
  useEffect(() => {
    latest.current = { onRead, haptics };
  });
  const tell = useCallback(
    (i: number) => {
      if (i >= 0 && latest.current.haptics) play('tick');
      latest.current.onRead?.(i < 0 ? null : { id: spark.id, index: i });
    },
    [spark.id],
  );
  useAnimatedReaction(
    () => index.value,
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(tell, now);
    },
  );
  const read = (x: number) => {
    'worklet';
    finger.value = clamp(x, 0, width);
  };
  const leave = () => {
    'worklet';
    finger.value = -1;
  };
  const pan = usePanGesture({
    enabled: open,
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    // @ts-expect-error Missing from the types. Lets a browser scroll the list.
    touchAction: 'pan-y',
    onBegin: (e) => read(e.x),
    onUpdate: (e) => read(e.x),
    onFinalize: leave,
  });
  const hover = useHoverGesture({ enabled: open && mouse, onUpdate: (e) => read(e.x), onFinalize: leave });
  const hands = useSimultaneousGestures(pan, hover);
  const post = useAnimatedStyle(() => {
    if (index.value < 0) return { opacity: 0 };
    const { down, h } = drawn.value;
    return { opacity: 1, transform: [{ translateX: (index.value / (count - 1)) * width }, { translateY: down + lineAt(shares, index.value) * h - row }] };
  });
  const below = useAnimatedStyle(() => ({ opacity: progress(t.value, 0.85, 1) }));

  return (
    <Animated.View style={[styles.row, { width, height: row }, place]}>
      <Svg pointerEvents="none" width={width} height={row + tall} style={styles.drawing}>
        <Fade id={fade} color={strong.fill} />
        <AnimatedPath fill={`url(#${fade})`} animatedProps={area} />
        <AnimatedPath fill="none" stroke={strong.fill} strokeLinejoin="round" strokeLinecap="round" animatedProps={line} />
      </Svg>
      <Press
        accessibilityLabel={`${spark.label}, ${text}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={onPress}
        style={[styles.press, { height: row }]}
      >
        <View style={styles.names}>
          <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.label, { color: theme.ink }]}>{spark.label}</Text>
          {spark.detail ? <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.detail, { color: theme.quiet }]}>{spark.detail}</Text> : null}
        </View>
        <Text maxFontSizeMultiplier={1.2} style={[styles.text, tabular, { color: theme.ink }]}>{text}</Text>
      </Press>
      <GestureDetector gesture={mouse ? hands : pan}>
        <View pointerEvents={open ? 'auto' : 'none'} style={[styles.reach, { width, height: tall }]}>
          <Animated.View pointerEvents="none" style={[styles.post, post]}>
            <View style={[styles.stem, { height: tall, backgroundColor: theme.ink }]} />
            <View style={[styles.dot, { backgroundColor: theme.ground, borderColor: theme.ink }]} />
          </Animated.View>
        </View>
      </GestureDetector>
      <Animated.View pointerEvents="none" style={[styles.marks, { top: row + tall + 8 }, below]}>
        {marks.map((m) => (
          <Text key={m.label} maxFontSizeMultiplier={1.2} style={[styles.mark, tabular, { color: theme.quiet, left: m.at * width - 40 }]}>{m.label}</Text>
        ))}
      </Animated.View>
      {first ? null : <View style={[styles.rule, { backgroundColor: theme.line }]} />}
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, top: 0, userSelect: 'none' },
  drawing: { position: 'absolute', left: 0, top: 0 },
  press: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SIDE },
  names: { flex: 1, paddingRight: SMALL.width + 12 },
  label: { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
  detail: { fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },
  text: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.4, minWidth: 72, textAlign: 'right' },
  reach: { overflow: 'hidden' },
  post: { position: 'absolute', left: -7, top: 0, width: 14, alignItems: 'center' },
  stem: { position: 'absolute', top: 0, width: 1, opacity: 0.5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, marginTop: -7 },
  marks: { position: 'absolute', left: 0, right: 0, height: 20 },
  mark: { position: 'absolute', width: 80, textAlign: 'center', fontSize: 13, lineHeight: 20 },
  rule: { position: 'absolute', left: SIDE, right: SIDE, top: -StyleSheet.hairlineWidth, height: StyleSheet.hairlineWidth },
});
