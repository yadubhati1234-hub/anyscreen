import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { CUT, type Piece, type Places } from './places';

type ColumnProps = {
  places: Places;
  /** How far down each of the times is at this moment. */
  ys: SharedValue<number[]>;
  /** One tone for bars, dots and line. */
  tone: string;
  /** Another one for the bars of these items: their places, as a text with commas. */
  strong?: string;
  until?: string;
  width: number;
  /** The line goes on this far above the first time and below the last one. */
  run: { above: number; below: number };
  onPress?: (item: number) => void;
};

/** The day itself. It is there twice: once as it was planned, and over it, down to the mark, as it has been. */
export const Column = memo(function Column({ places: { pieces, gaps, at, y }, ys, tone, strong = tone, until = '', width, run, onPress }: ColumnProps) {
  const live = until.split(',');
  const last = at.length - 1;
  return (
    <>
      <Line {...{ ys, tone, width }} a={0} b={0} above={run.above} />
      {gaps.map(({ a, b }) => (
        <Line key={a} {...{ ys, tone, width, a, b }} />
      ))}
      <Line {...{ ys, tone, width }} a={last} b={last} below={run.below} />
      {pieces.map((piece, i) =>
        piece.way ? <Dots key={i} {...{ piece, ys, tone, width }} long={y[piece.b] - y[piece.a]} /> : <Bar key={i} {...{ piece, ys, width }} tone={live.includes(String(piece.item)) ? strong : tone} onPress={onPress && (() => onPress(piece.item))} />,
      )}
    </>
  );
});

type LineProps = { a: number; b: number; ys: SharedValue<number[]>; tone: string; width: number; above?: number; below?: number };

function Line({ a, b, ys, tone, width, above = 0, below = 0 }: LineProps) {
  const place = useAnimatedStyle(() => ({ top: ys.value[a] - above, height: ys.value[b] - ys.value[a] + above + below }), [a, b, above, below]);
  return <Animated.View pointerEvents="none" style={[styles.part, { left: (width - THIN) / 2, width: THIN, backgroundColor: tone }, place]} />;
}

type PartProps = { piece: Piece; ys: SharedValue<number[]>; tone: string; width: number };

function Bar({ piece: { a, b, left, width: share, round, trim }, ys, tone, width, onPress }: PartProps & { onPress?: () => void }) {
  const place = useAnimatedStyle(() => ({ top: ys.value[a] + trim[0], height: Math.max(0, ys.value[b] + trim[1] - ys.value[a] - trim[0]) }), [a, b, trim]);
  // Bars side by side have the same cut between them as bars under each other.
  const from = left * width + (left > 0 ? CUT / 2 : 0);
  const to = (left + share) * width - (left + share < 1 - 1e-9 ? CUT / 2 : 0);
  const [topLeft, topRight, bottomRight, bottomLeft] = round.map((is) => (is ? RADIUS : 0));
  return (
    <Animated.View
      style={[
        styles.part,
        { left: from, width: to - from, backgroundColor: tone, borderTopLeftRadius: topLeft, borderTopRightRadius: topRight, borderBottomRightRadius: bottomRight, borderBottomLeftRadius: bottomLeft },
        place,
      ]}>
      {/* The words beside it do the same and are what screen readers use. */}
      {onPress ? <Pressable aria-hidden accessible={false} tabIndex={-1} onPress={onPress} style={StyleSheet.absoluteFill} /> : null}
    </Animated.View>
  );
}

/** As many dots as fit at rest. When the line grows here they move apart. */
function Dots({ piece, ys, tone, width, long }: PartProps & { long: number }) {
  const { a, b, left, width: share } = piece;
  const count = Math.max(2, Math.round(long / PITCH));
  return (
    <View pointerEvents="none" style={[styles.part, { left: (left + share / 2) * width - DOT / 2, top: 0 }]}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} {...{ a, b, ys, tone }} t={(i + 0.5) / count} />
      ))}
    </View>
  );
}

function Dot({ a, b, t, ys, tone }: { a: number; b: number; t: number; ys: SharedValue<number[]>; tone: string }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: ys.value[a] + (ys.value[b] - ys.value[a]) * t - DOT / 2 }] }), [a, b, t]);
  return <Animated.View style={[styles.dot, { backgroundColor: tone }, place]} />;
}

const THIN = 2;
const RADIUS = 8;
const DOT = 5;
const PITCH = 10;

const styles = StyleSheet.create({
  part: { position: 'absolute' },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2 },
});
