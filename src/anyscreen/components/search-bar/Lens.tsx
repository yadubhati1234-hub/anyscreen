import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon, springs, useTheme } from '../../foundation';

/** It leans towards the text while someone types, and goes round in a small circle while the app is looking. */
export function Lens({ open, busy }: { open: SharedValue<number>; busy: boolean }) {
  const { ink } = useTheme();
  const still = useReducedMotion();
  const angle = useSharedValue(0);
  /** How wide the circle is, 0 to 1. It widens out of its place and closes back into it. */
  const wide = useSharedValue(0);
  useEffect(() => {
    wide.value = withSpring(busy ? 1 : 0, springs.settle, (done) => {
      if (done && !busy) cancelAnimation(angle);
    });
    if (busy && !still) angle.value = withRepeat(withTiming(angle.value + 1, { duration: 820, easing: Easing.linear }), -1);
  }, [busy, still]);

  const style = useAnimatedStyle(() => {
    const a = angle.value * 2 * Math.PI;
    return {
      // Without movement, a wait still shows.
      opacity: still ? 1 - 0.55 * wide.value : 1,
      transform: [
        { translateX: open.value * 1.5 + (still ? 0 : Math.cos(a) * ROUND * wide.value) },
        { translateY: still ? 0 : Math.sin(a) * ROUND * wide.value },
        { rotate: `${-open.value * 28}deg` },
      ],
    };
  });
  return (
    <Animated.View style={style}>
      <Icon name="search" size={22} color={ink} weight={2.2} />
    </Animated.View>
  );
}

const ROUND = 3.5;
