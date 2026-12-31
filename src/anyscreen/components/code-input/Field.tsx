import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  makeMutable,
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { buzz, fling, mix, progress, readableOn, spring, springs, useTheme, useTones } from '../../foundation';
import { type FieldProps, RUN, shared } from './code';
import { type Cells, cellsAt, outline, seams } from './fuse';

/** Plain cells, one for each digit. The right code melts them into one bar in your colour. */
export function Field({ full, height, length, value, before, phase, misses, focused, color, haptics }: FieldProps) {
  const theme = useTheme();
  const { at } = useTones();
  const body = color ?? theme.slab;
  const onBody = color ? at(readableOn(color) === '#ffffff' ? 0.99 : 0.16) : theme.onSlab;
  /** 0 to 1 and back while the code is being checked. */
  const breath = useSharedValue(0);
  const fuse = useSharedValue(0);
  /** The bar settling back out to the full width after its cells were pulled together. */
  const whole = useSharedValue(0);
  const shake = useSharedValue(0);
  const press = useSharedValue(0);
  /** How far each cell has been knocked down by its digit. */
  const dips = useMemo(() => Array.from({ length }, () => makeMutable(0)), [length]);
  const cells = useDerivedValue(() => cellsAt(full, length, GAP - breath.value * 4, fuse.value, whole.value));

  useEffect(() => {
    breath.value =
      phase === 'checking'
        ? withDelay(RUN, withRepeat(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.quad) }), -1, true))
        : withSpring(0, springs.settle);
    fuse.value = phase === 'right' ? withSpring(1, FUSE) : withSpring(0, springs.settle);
    whole.value = phase === 'right' ? withDelay(330, withSpring(1, OUT)) : withSpring(0, springs.settle);
  }, [phase, breath, fuse, whole]);
  useEffect(() => {
    if (misses) shake.value = fling(0, { ...SHAKE, velocity: 620 });
  }, [misses, shake]);

  // The spring creeps for a long time after the last notch looks full, so its landing is told by position.
  useAnimatedReaction(
    () => fuse.value > 0.94,
    (closed, was) => {
      if (!closed || was !== false) return;
      press.value = withSequence(withSpring(1, springs.track), withSpring(0, springs.settle));
      if (haptics) buzz('confirm');
    },
    [haptics],
  );

  const place = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { translateY: press.value * 3 }, { scale: 1 - press.value * 0.022 }],
  }));
  const kept = shared(before, value);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, place]}>
      <Keys full={full} length={length} height={height} cells={cells} fuse={fuse} dips={dips} body={body} />
      {Array.from({ length }, (_, i) => (
        <Cell
          key={i}
          index={i}
          char={value[i] ?? ''}
          cells={cells}
          height={height}
          dip={dips[i]}
          fuse={fuse}
          inks={[theme.ink, onBody]}
          stampAfter={value.length - kept > 1 ? ((i - kept) * RUN) / length : 0}
          fallAfter={(before.length - 1 - i) * 42}
        />
      ))}
      <Caret
        at={Math.min(value.length, length - 1)}
        on={focused && value.length < length}
        runs={value.length - kept > 1}
        color={theme.ink}
        cells={cells}
        height={height}
      />
    </Animated.View>
  );
}

type KeysProps = {
  full: number;
  length: number;
  height: number;
  cells: SharedValue<Cells>;
  fuse: SharedValue<number>;
  dips: SharedValue<number>[];
  body: string;
};

/** One path draws all cells, because two rounded views can touch but never melt. */
const Keys = memo(function Keys({ full, length, height, cells, fuse, dips, body }: KeysProps) {
  const theme = useTheme();
  const radius = height * 0.25;
  const shape = useDerivedValue(() => {
    const s = seams(fuse.value, cells.value.gap, height, radius);
    const down = dips.map((d) => d.value);
    return {
      body: outline(cells.value, length, height, radius, s, down),
      rim: outline(cells.value, length, height, radius, s, down, 0.5),
    };
  });
  const cell = useAnimatedProps(() => ({ d: shape.value.body }));
  // The colour runs in as the cells do.
  const bar = useAnimatedProps(() => ({ d: shape.value.body, opacity: progress(fuse.value, 0.15, 0.7) }));
  const rim = useAnimatedProps(() => ({ d: shape.value.rim, opacity: 1 - Math.min(1, Math.max(0, fuse.value) * 2) }));
  return (
    <Svg width={full} height={height + 4} style={styles.keys}>
      <AnimatedPath animatedProps={cell} fill={theme.well} />
      <AnimatedPath animatedProps={bar} fill={body} />
      <AnimatedPath animatedProps={rim} fill="none" stroke={theme.line} strokeWidth={1} />
    </Svg>
  );
});

type CellProps = {
  index: number;
  char: string;
  cells: SharedValue<Cells>;
  height: number;
  dip: SharedValue<number>;
  fuse: SharedValue<number>;
  /** The digit's colour on a cell, and on the bar. */
  inks: [string, string];
  stampAfter: number;
  fallAfter: number;
};

/** One place in the code, with the digit in it and the last ones still falling out. */
const Cell = memo(function Cell({ index, char, cells, height, dip, fuse, inks, stampAfter, fallAfter }: CellProps) {
  const [marks, setMarks] = useState([{ id: 0, char, after: stampAfter }]);
  const now = marks[marks.length - 1];
  if (now.char !== char) setMarks([...marks.filter((m) => m.char).slice(-2), { id: now.id + 1, char, after: stampAfter }]);
  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: cells.value.left + index * (cells.value.width + cells.value.gap) + cells.value.width / 2 - height / 2 },
      { translateY: dip.value },
    ],
  }));
  return (
    <Animated.View style={[styles.cell, { width: height, height }, place]}>
      {marks.map((m) =>
        m.char ? <Mark key={m.id} char={m.char} height={height} dip={dip} fuse={fuse} inks={inks} after={m.after} leaves={m === now ? undefined : now.char ? 0 : fallAfter} /> : null,
      )}
    </Animated.View>
  );
});

type MarkProps = Pick<CellProps, 'char' | 'height' | 'dip' | 'fuse' | 'inks'> & { after: number; leaves?: number };

function Mark({ char, height, dip, fuse, inks, after, leaves }: MarkProps) {
  const still = useReducedMotion();
  const [delay] = useState(after);
  const stamp = useSharedValue(0);
  const fall = useSharedValue(0);
  const gone = leaves !== undefined;
  useEffect(() => {
    if (gone) {
      fall.value = withDelay(Math.max(0, leaves), withTiming(1, { duration: leaves ? 260 : 190, easing: Easing.in(Easing.quad) }));
    } else {
      stamp.value = withDelay(delay, withSpring(1, STAMP));
      dip.value = withDelay(delay + 55, withSequence(withTiming(2.5, { duration: 30 }), withSpring(0, springs.pop)));
    }
  }, [gone, leaves, delay, stamp, fall, dip]);
  const [ink, onBar] = inks;
  const style = useAnimatedStyle(() => ({
    color: interpolateColor(fuse.value, [0.3, 0.6], [ink, onBar]),
    opacity: Math.min(1, stamp.value * 2.5) * (still ? 1 - fall.value : 1),
    transform: [
      { translateY: still ? 0 : fall.value * height },
      { rotate: `${still ? 0 : fall.value * 24}deg` },
      { scale: mix(1.9, 1, stamp.value) },
    ],
  }));
  return (
    <Animated.Text allowFontScaling={false} style={[styles.digit, { fontSize: height * 0.5, lineHeight: height }, style]}>
      {char}
    </Animated.Text>
  );
}

type CaretProps = {
  at: number;
  on: boolean;
  /** A pasted code is running in, and the caret runs ahead of it. */
  runs: boolean;
  color: string;
  cells: SharedValue<Cells>;
  height: number;
};

/** One caret for all cells, and a ring around the one it is in. Between two cells the caret lies down and slips through the gap. */
function Caret({ at, on, runs, color, cells, height }: CaretProps) {
  const place = useSharedValue(at);
  const held = useSharedValue(0);
  const seen = useSharedValue(0);
  useEffect(() => {
    place.value = runs ? withTiming(at, { duration: RUN, easing: Easing.linear }) : withSpring(at, CARET);
    seen.value = on
      ? withSequence(
          withTiming(1, { duration: 60 }),
          withRepeat(withSequence(withDelay(520, withTiming(0, { duration: 90 })), withDelay(380, withTiming(1, { duration: 90 }))), -1),
        )
      : withDelay(runs ? RUN : 0, withTiming(0, { duration: 80 }));
    held.value = withDelay(runs && !on ? RUN : 0, withTiming(on ? 1 : 0, { duration: 140 }));
  }, [at, on, runs, place, seen, held]);
  const around = useAnimatedStyle(() => ({
    opacity: held.value,
    width: cells.value.width,
    transform: [{ translateX: cells.value.left + place.value * (cells.value.width + cells.value.gap) }],
  }));
  const style = useAnimatedStyle(() => {
    // 1 in the middle of a gap, 0 well inside a cell.
    const near = 1 - Math.abs((place.value - Math.floor(place.value)) * 2 - 1);
    const tall = 1 - Math.min(1, near * 1.7) * 0.88;
    return {
      opacity: seen.value,
      transform: [
        { translateX: cells.value.left + place.value * (cells.value.width + cells.value.gap) + cells.value.width / 2 - 1.25 },
        // As much longer as it gets lower, like something soft.
        { scaleX: 1 / tall },
        { scaleY: tall },
      ],
    };
  });
  return (
    <>
      <Animated.View style={[styles.ring, { borderColor: color, height, borderRadius: height * 0.25 }, around]} />
      <Animated.View style={[styles.caret, { backgroundColor: color, top: height * 0.28, height: height * 0.44 }, style]} />
    </>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Between two cells, in points. */
const GAP = 8;
/** Slow enough to see the corners go, the edges meet and the notches fill, one after the other. */
const FUSE = spring(0.72, 1);
/** The bar is wet for a moment and swings out past its width once. */
const OUT = spring(0.44, 0.62);
/** Comes down hard and doesn't bounce: the cell gives instead. */
const STAMP = spring(0.17, 1);
const CARET = spring(0.26, 0.92);
/** Four quick swings of the head, each about half of the one before. */
const SHAKE = spring(0.13, 0.11);

const styles = StyleSheet.create({
  keys: { position: 'absolute', overflow: 'visible' },
  cell: { position: 'absolute', overflow: 'hidden', alignItems: 'center' },
  digit: { position: 'absolute', fontWeight: '500', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  ring: { position: 'absolute', left: 0, top: 0, borderWidth: 2 },
  caret: { position: 'absolute', width: 2.5, borderRadius: 1.25 },
});
