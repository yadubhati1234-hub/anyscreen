import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { gradient } from '../../foundation';
import { edgeAt } from './ridge';

type BeadProps = {
  size: number;
  /** From 0 (off) to 1 (on). */
  at: SharedValue<number>;
  /** Its colours while off and while on. */
  off: string;
  on: string;
};

/**
 * A ball, with a half in each colour, that turns over as it rolls. Drawn like the moon: the edge
 * between the halves is an ellipse that closes and opens again. The light on it belongs to the room and doesn't turn.
 */
export function Bead({ size, at, off, on }: BeadProps) {
  const first = { backgroundColor: off };
  const second = { backgroundColor: on };
  const round = { width: size, height: size, borderRadius: size / 2 };

  // What comes round comes from behind, on the side it rolls away from.
  const half = useAnimatedStyle(() => ({ opacity: at.value > 0.002 ? 1 : 0 }));
  const closing = useAnimatedStyle(() => {
    const edge = edgeAt(at.value);
    return { opacity: edge > 0 ? 1 : 0, transform: [{ scaleX: Math.max(edge, 0.001) }] };
  });
  const opening = useAnimatedStyle(() => {
    const edge = edgeAt(at.value);
    return { opacity: edge < 0 ? 1 : 0, transform: [{ scaleX: Math.max(-edge, 0.001) }] };
  });

  return (
    <View style={[round, styles.clip, first]}>
      <Animated.View style={[styles.left, second, half]} />
      <Animated.View style={[styles.over, round, first, closing]} />
      <Animated.View style={[styles.over, round, second, opening]} />
      <View style={[styles.over, round, SHADE, styles.rim]} />
    </View>
  );
}

const SHADE = gradient('radial-gradient(circle at 42% 30%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.05) 74%, rgba(0,0,0,0.12) 100%)');

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  left: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%' },
  over: { position: 'absolute', left: 0, top: 0 },
  rim: { boxShadow: 'inset 0px 1px 0.5px rgba(255,255,255,0.3)' },
});
