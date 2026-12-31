import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { gradient } from '../../foundation';
import { CRATERS } from './sky';

/** The sun, and the moon that slides over it from the side it is going to. */
export function Disc({ size, t }: { size: number; t: SharedValue<number> }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  const moon = useAnimatedStyle(() => ({ transform: [{ translateX: 1.04 * size * (1 - t.value) }, { rotate: `${40 * (1 - t.value)}deg` }] }));
  const shine = `inset 0px ${size * 0.025}px ${size * 0.03}px rgba(255,255,255,0.7), inset 0px ${-size * 0.03}px ${size * 0.05}px`;
  return (
    <View style={[round, { boxShadow: `0px ${size * 0.05}px ${size * 0.14}px rgba(0,0,0,0.28)` }]}>
      <View style={[round, styles.clip]}>
        <View style={[StyleSheet.absoluteFill, gradient(SUN), { borderRadius: size / 2, boxShadow: `${shine} rgba(190,90,0,0.45)` }]} />
        <Animated.View style={[round, styles.moon, gradient(MOON), { boxShadow: `${shine} rgba(60,66,84,0.4)` }, moon]}>
          {CRATERS.map(([x, y, r]) => {
            const wide = size * r;
            return (
              <View
                key={x}
                style={[styles.crater, { width: wide, height: wide, borderRadius: wide / 2, left: (size * (1 + x)) / 2 - wide / 2, top: (size * (1 + y)) / 2 - wide / 2, boxShadow: `inset 0px ${size * 0.02}px ${size * 0.03}px rgba(60,66,84,0.42)` }]}
              />
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
}

// The same in every theme, as they are in every sky.
const SUN = 'linear-gradient(160deg, #ffd65c 0%, #fbb621 60%, #f7a30f 100%)';
const MOON = 'linear-gradient(160deg, #eceef3 0%, #cfd3dd 60%, #bfc4d0 100%)';

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  moon: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  crater: { position: 'absolute', backgroundColor: '#aeb4c2' },
});
