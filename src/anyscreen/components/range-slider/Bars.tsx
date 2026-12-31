import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';

import { clamp, spring } from '../../foundation';

/** One end of the range: where it is, in points from the left, and whether a hand is on it. */
export type End = { x: SharedValue<number>; held: SharedValue<number> };

type BarsProps = {
  counts: readonly number[];
  width: number;
  height: number;
  from: End;
  to: End;
  strong: string;
  pale: string;
};

/** Fine bars on a line, one for each part of the way from the lowest value to the highest. */
export const Bars = memo(function Bars({ counts, width, height, ...rest }: BarsProps) {
  const pitch = width / counts.length;
  const most = Math.max(1, ...counts);
  const thick = pitch * 0.62;
  return (
    <View pointerEvents="none" style={[styles.field, { height }]}>
      {counts.map((count, i) => (
        <Bar key={i} left={(i + 0.5) * pitch - thick / 2} thick={thick} height={height} share={count / most} {...rest} />
      ))}
    </View>
  );
});

type BarProps = Omit<BarsProps, 'counts' | 'width'> & { left: number; thick: number; share: number };

const Bar = memo(function Bar({ left, thick, height, share, from, to, strong, pale }: BarProps) {
  const tall = useDerivedValue(() => withSpring(share * height, GROW), [share, height]);

  const raised = useAnimatedStyle(() => ({ transform: [{ translateY: height - Math.max(share ? 3 : 0, tall.value) }] }), [height, share]);
  /** The strong part ends where the handle is, also in the middle of the bar. */
  const covered = useAnimatedStyle(() => {
    const start = clamp(from.x.value - left, 0, thick);
    const end = clamp(to.x.value - left, 0, thick);
    return { transform: [{ translateX: start }, { scaleX: Math.max(0, end - start) / thick }] };
  }, [left, thick]);

  return (
    <Animated.View style={[styles.bar, { left, width: thick, height, borderTopLeftRadius: thick / 2, borderTopRightRadius: thick / 2, backgroundColor: pale }, raised]}>
      <Animated.View style={[styles.cover, { backgroundColor: strong }, covered]} />
    </Animated.View>
  );
});

/** New counts: slow enough to see the shape change. */
const GROW = spring(0.5, 0.86);

const styles = StyleSheet.create({
  field: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  bar: { position: 'absolute', top: 0, overflow: 'hidden' },
  cover: { ...StyleSheet.absoluteFill, transformOrigin: '0% 50%' },
});
