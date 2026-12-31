import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { progress } from '../../foundation';
import { FAR, NEAR, STAR, STARS } from './sky';

type SceneProps = {
  t: SharedValue<number>;
  /** A hundredth of the height. */
  unit: number;
};

/** Two rows, of which the nearer one goes down faster. */
export function Clouds({ t, unit }: SceneProps) {
  const far = useAnimatedStyle(() => ({ transform: [{ translateY: 88 * unit * t.value }] }));
  const near = useAnimatedStyle(() => ({ transform: [{ translateY: 116 * unit * t.value }, { translateX: -14 * unit * t.value }] }));
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styles.far, far]}>
        <Heads of={FAR} unit={unit} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, near]}>
        <Heads of={NEAR} unit={unit} />
      </Animated.View>
    </>
  );
}

function Heads({ of, unit }: { of: typeof FAR | typeof NEAR; unit: number }) {
  return of.map(([x, y, r]) => (
    <View key={x} style={[styles.head, { left: (x - r) * unit, top: (y - r) * unit, width: 2 * r * unit, height: 2 * r * unit, borderRadius: r * unit }]} />
  ));
}

/** They come up one after the other as it gets dark. */
export function Stars({ t, unit }: SceneProps) {
  return STARS.map((star, i) => <Star key={i} at={star} i={i} t={t} unit={unit} />);
}

function Star({ at: [x, y, size], i, t, unit }: SceneProps & { at: (typeof STARS)[number]; i: number }) {
  const up = useAnimatedStyle(() => {
    const there = progress(t.value, 0.4 + 0.05 * i, 0.68 + 0.04 * i);
    return { opacity: there, transform: [{ translateY: -14 * unit * (1 - there) }, { scale: there }] };
  });
  const half = size * unit;
  return (
    <Animated.View style={[styles.star, { left: x * unit - half, top: y * unit - half }, up]}>
      <Svg width={2 * half} height={2 * half} viewBox="-1 -1 2 2">
        <Path d={STAR} fill="#ffffff" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  far: { opacity: 0.55 },
  head: { position: 'absolute', backgroundColor: '#ffffff' },
  star: { position: 'absolute' },
});
