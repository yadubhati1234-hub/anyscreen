import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { progress, Slab } from '../../foundation';

type KeysProps = {
  /** 0 while it is one button, 1 when it is the keys. */
  turn: SharedValue<number>;
  width: number;
  /** How many keys the button breaks into. */
  count: number;
  button: ReactNode;
  keys: ReactNode;
};

/**
 * The button breaks along five lines, and its pieces turn pale and are the cells the code is typed in. When the code is
 * right, `CodeInput` melts them back into one, in the button's colour.
 */
export function Keys({ turn, width, count, button, keys }: KeysProps) {
  const tall = keyHeight(width, count);
  const whole = useAnimatedStyle(() => ({ opacity: 1 - progress(turn.value, 0, 0.12), transform: [{ translateX: turn.value > 0.5 ? -9999 : 0 }] }));
  const broken = useAnimatedStyle(() => ({ opacity: turn.value > 0 ? 1 - progress(turn.value, 0.94, 0.98) : 0 }));
  const over = useAnimatedStyle(() => ({ opacity: progress(turn.value, 0.62, 0.94) }));
  return (
    <View style={{ height: Math.max(BUTTON.height, tall) }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, broken]}>
        {Array.from({ length: count }, (_, i) => (
          <Piece key={i} turn={turn} index={i} count={count} width={width} tall={tall} />
        ))}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, over]}>{keys}</Animated.View>
      <Animated.View style={[styles.button, whole]}>{button}</Animated.View>
    </View>
  );
}

type PieceProps = { turn: SharedValue<number>; index: number; count: number; width: number; tall: number };

function Piece({ turn, index, count, width, tall }: PieceProps) {
  const first = index === 0;
  const last = index === count - 1;
  const radius = tall * 0.25;
  // Width and corners are animated here: six small views for a third of a second.
  const cut = useAnimatedStyle(() => {
    const open = progress(turn.value, 0.04, 0.72);
    const gap = GAP * open;
    const own = (width - gap * (count - 1)) / count;
    const outer = BUTTON.radius + (radius - BUTTON.radius) * open;
    const inner = radius * open;
    return {
      left: index * (own + gap),
      width: own + (open === 0 && !last ? 0.5 : 0),
      height: BUTTON.height + (tall - BUTTON.height) * open,
      borderTopLeftRadius: first ? outer : inner,
      borderBottomLeftRadius: first ? outer : inner,
      borderTopRightRadius: last ? outer : inner,
      borderBottomRightRadius: last ? outer : inner,
    };
  });
  // Each piece shows its own part of the one reflection, so the light stays where it was.
  const behind = useAnimatedStyle(() => ({ left: (-index * width) / count }));
  return (
    <Animated.View style={[styles.piece, cut]}>
      <Animated.View style={[styles.slab, { width }, behind]}>
        <Slab radius={BUTTON.radius} />
      </Animated.View>
    </Animated.View>
  );
}

/** The height `CodeInput` gives its keys at this width. */
export function keyHeight(width: number, count: number) {
  return Math.min(74, Math.round(((width - (count - 1) * GAP) / count) * 1.26));
}

/** The large `Button`. */
const BUTTON = { height: 58, radius: 20 };
/** Between two keys of a `CodeInput`. */
const GAP = 8;

const styles = StyleSheet.create({
  button: { position: 'absolute', left: 0, right: 0, top: 0 },
  piece: { position: 'absolute', top: 0, overflow: 'hidden' },
  slab: { position: 'absolute', top: 0, bottom: 0 },
});
