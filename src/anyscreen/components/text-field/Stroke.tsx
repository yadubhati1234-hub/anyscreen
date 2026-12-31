import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { mix } from '../../foundation';
import { type Point, strokeAt } from './fold';

type StrokeProps = {
  left: SharedValue<number>;
  right: SharedValue<number>;
  /** 0 is a line, 1 a tick. */
  fold: SharedValue<number>;
  /** 0 to 1, how wrong it is. */
  heavy: SharedValue<number>;
  /** How far above the line the foot of the tick stands. */
  rise: number;
  color: string;
  wrong: string;
};

/** The line under the text, which can fold up into a tick. Two bars that share an end, so only transforms move. */
export function Stroke({ left, right, fold, heavy, rise, color, wrong }: StrokeProps) {
  const short = useAnimatedStyle(() => {
    const { tail, corner } = strokeAt(fold.value, left.value, right.value, rise);
    return { backgroundColor: interpolateColor(heavy.value, [0, 1], [color, wrong]), transform: bar(tail, corner, heavy.value) };
  });
  const long = useAnimatedStyle(() => {
    const { corner, tip } = strokeAt(fold.value, left.value, right.value, rise);
    return { backgroundColor: interpolateColor(heavy.value, [0, 1], [color, wrong]), transform: bar(tip, corner, heavy.value) };
  });
  return (
    <View pointerEvents="none" style={styles.origin}>
      <Animated.View style={[styles.bar, short]} />
      <Animated.View style={[styles.bar, long]} />
    </View>
  );
}

const LENGTH = 100;

/** Lays a bar from `end` to a little past `corner`, so that the two make a sharp corner. */
function bar(end: Point, corner: Point, heavy: number) {
  'worklet';
  const dx = corner.x - end.x;
  const dy = corner.y - end.y;
  const far = Math.hypot(dx, dy);
  const long = far < 0.5 ? 0 : far + 1;
  return [
    { translateX: end.x },
    { translateY: end.y },
    { rotate: `${far < 0.5 ? 0 : Math.atan2(dy, dx)}rad` },
    { scaleX: long / LENGTH },
    { scaleY: mix(0.5, 1, heavy) },
  ];
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: 0, top: 0 },
  bar: { position: 'absolute', left: 0, top: -2, width: LENGTH, height: 4, transformOrigin: 'left center' },
});
