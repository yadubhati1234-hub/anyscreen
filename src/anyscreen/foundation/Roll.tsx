import { memo, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ltr } from './ltr';
import { clamp } from './math';
import { springs } from './motion';

export type RollProps = {
  /** The number as it should read, with whatever belongs to it: "24", "1½ tbsp", "€ 1.2 kg". */
  text: string;
  /** What `text` stands for. It rolls up when this grows and down when it shrinks. */
  value: number;
  size: number;
  color: string;
  weight?: TextStyle['fontWeight'];
  align?: 'left' | 'center';
  /** Set while the number is running: the milliseconds until it changes again. It then rolls evenly, and blurs. */
  pace?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A number printed on drums, one for each character. A drum turns by one line at each change, however
 * far the number jumps. Those that stay the same stand still, and all make room for a digit more or less.
 */
export const Roll = memo(function Roll({ text, value, size, color, weight = '500', align = 'left', pace, style }: RollProps) {
  const last = useRef(value);
  const up = value >= last.current;
  useEffect(() => {
    last.current = value;
  });

  const [, before, whole, part, after] = text.replaceAll(' ', '\u00a0').match(PARTS)!;
  const [measuredBefore, setBeforeWidth] = useState(0);
  const [measuredAfter, setAfterWidth] = useState(0);
  const beforeWidth = before ? measuredBefore : 0;
  const afterWidth = after ? measuredAfter : 0;
  // Empty places wait at both ends, so that a new digit has somewhere to roll in from.
  const [places, setPlaces] = useState([whole.length + 2, part.length + 1]);
  if (places[0] < whole.length + 2 || places[1] < part.length + 1) {
    setPlaces([Math.max(places[0], whole.length + 2), Math.max(places[1], part.length + 1)]);
  }

  const width = roomFor(whole + part, size);
  const start = (align === 'center' ? -(beforeWidth + width + afterWidth) / 2 : 0) + beforeWidth;
  const point = start + roomFor(whole, size);
  const shared = { up, pace, tick: value, size, color, weight };
  let left = point;
  let right = point;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.row, { height: lineOf(size), justifyContent: align === 'center' ? 'center' : 'flex-start' }, style]}
    >
      <View style={styles.origin}>
        {Array.from({ length: places[0] }, (_, i) => {
          // Counted from the right, so that the units stay the units when the number gets longer.
          const char = whole[whole.length - 1 - i] ?? '';
          const x = left;
          left -= slot(char) * size;
          return <Cell key={`w${i}`} {...shared} char={char} x={x} hangs />;
        })}
        {Array.from({ length: places[1] }, (_, i) => {
          const char = part[i] ?? '';
          const x = right;
          right += char ? slot(char) * size : 0;
          return <Cell key={`p${i}`} {...shared} char={char} x={x} />;
        })}
        <Cell {...shared} char={before} x={start - beforeWidth} onWidth={setBeforeWidth} />
        <Cell {...shared} char={after} x={start + width} onWidth={setAfterWidth} />
      </View>
    </View>
  );
});

type CellProps = Pick<RollProps, 'size' | 'color' | 'weight' | 'pace'> & {
  char: string;
  up: boolean;
  /** Changes with every change of the number, also when this character stays the same. */
  tick: number;
  /** Where it begins, or where it ends if it `hangs` to the left. */
  x: number;
  hangs?: boolean;
  /** Given for words, which are as wide as they are. */
  onWidth?: (width: number) => void;
};

/** One place in the number, with the last few characters that were in it stacked above or below. */
const Cell = memo(function Cell({ char, up, tick, pace, x, hangs = false, onWidth, size, color, weight }: CellProps) {
  const [lines, setLines] = useState([{ at: 0, char }]);
  const now = lines[lines.length - 1];
  if (now.char !== char) {
    const at = now.at + (up ? 1 : -1);
    setLines([...lines.filter((l) => l.at !== at).slice(-3), { at, char }]);
  }

  const turn = useSharedValue(0);
  const left = useSharedValue(x);
  /** 0 at rest, 1 while it runs too fast to read. */
  const rush = useSharedValue(0);
  const still = useReducedMotion();
  // Once it has run, the copies for the blur stay, or they would vanish before it has come to rest.
  const [blurs, setBlurs] = useState(false);
  if (pace && !blurs && !still) setBlurs(true);
  const { at } = now;
  const seen = useRef(at);
  useEffect(() => {
    const moved = seen.current !== at;
    seen.current = at;
    rush.value = withTiming(!still && pace && pace < 170 && moved ? 1 : 0, { duration: 90 });
    turn.value = pace ? withTiming(at, { duration: pace, easing: Easing.linear }) : withSpring(at, springs.snap);
  }, [at, tick, pace, still, rush, turn]);
  useEffect(() => {
    left.value = withSpring(x, springs.snap);
  }, [x, left]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }] }));

  // Wide enough for the longest of them, and no wider: an empty box out to the side could be scrolled to in a browser.
  const room = Math.max(...lines.map((l) => l.char.length)) * size * 1.2;
  const look: TextStyle = { fontSize: size, lineHeight: lineOf(size), color, fontWeight: weight, fontVariant: ['tabular-nums'] };
  return (
    <Animated.View style={[styles.cell, { width: room, left: hangs ? -room : 0 }, hangs && styles.hangs, place]}>
      {(still ? [now] : lines).map((l) =>
        l.char ? (
          <Line
            key={l.at}
            at={l.at}
            char={l.char}
            turn={turn}
            rush={rush}
            size={size}
            look={onWidth ? look : { ...look, width: slot(l.char) * size, textAlign: 'center' }}
            still={still}
            blurs={blurs}
            onWidth={l === now ? onWidth : undefined}
          />
        ) : null,
      )}
    </Animated.View>
  );
});

type LineProps = {
  at: number;
  char: string;
  turn: SharedValue<number>;
  rush: SharedValue<number>;
  size: number;
  look: TextStyle;
  still: boolean;
  blurs: boolean;
  onWidth?: (width: number) => void;
};

function Line({ blurs, onWidth, ...line }: LineProps) {
  return (
    <>
      <Print {...line} ghost={0} onWidth={onWidth} />
      {blurs ? GHOSTS.map((ghost) => <Print key={ghost} {...line} ghost={ghost} />) : null}
    </>
  );
}

function Print({ at, char, turn, rush, size, look, still, ghost, onWidth }: Omit<LineProps, 'blurs'> & { ghost: number }) {
  const style = useAnimatedStyle(() => {
    if (still) return { opacity: 1, transform: [] };
    // A quarter turn from the front it stands edge on, and is out of sight.
    const angle = (clamp(at - turn.value, -1, 1) * Math.PI) / 2;
    const facing = Math.cos(angle);
    return {
      opacity: clamp(facing * 1.5 - 0.5, 0, 1) * (ghost ? 0.34 * rush.value : 1 - 0.5 * rush.value),
      transform: [{ translateY: (Math.sin(angle) * DRUM + ghost * rush.value) * size }, { scaleY: Math.max(0.01, facing) }],
    };
  });
  return (
    <Animated.Text
      allowFontScaling={false}
      numberOfLines={1}
      onLayout={onWidth && ((e) => onWidth(e.nativeEvent.layout.width))}
      style={[styles.glyph, look, style]}
    >
      {char}
    </Animated.Text>
  );
}

/** What comes before the number, its whole part, the rest of it (in a time the minutes), and what comes after. */
const PARTS = /^([^\d¼½¾]*)((?:\d{1,3}(?:,\d{3})+|\d*))([.,:]?\d*[¼½¾]?)(.*)$/;

/** The room a character gets, as a share of the size. Digits are all the same, so nothing wobbles. */
const slot = (char: string) => (char === '.' || char === ',' || char === ':' ? 0.29 : /[¼½¾]/.test(char) ? 0.92 : 0.63);

/** Roughly how wide a number comes out, for leaving room before it is there. */
export const roomFor = (text: string, size: number) => [...text].reduce((sum, c) => sum + slot(c) * size, 0);

/** Whole points, or neighbouring rows would sit half a pixel apart. */
const lineOf = (size: number) => Math.round(size * 1.2);
/** Radius of the drums, as a share of the size. */
const DRUM = 0.66;
/** React Native can't blur along one axis. Faint copies just above and below, closer than a stroke is thick, do the same. */
const GHOSTS = [-0.075, -0.0375, 0.0375, 0.075];

const styles = StyleSheet.create({
  row: { flexDirection: 'row', ...ltr },
  origin: { width: 0 },
  cell: { position: 'absolute', alignItems: 'flex-start' },
  hangs: { alignItems: 'flex-end' },
  glyph: { position: 'absolute', includeFontPadding: false },
});
