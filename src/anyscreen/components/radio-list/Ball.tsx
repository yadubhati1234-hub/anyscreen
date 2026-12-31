import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Slab, useTheme } from '../../foundation';

/** The ball that fills the chosen ring. It throws a shadow while it is in the air, and the dot on it closes a little. */
export function Ball({ size, lift }: { size: number; lift: SharedValue<number> }) {
  const theme = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  const above = useAnimatedStyle(() => ({ opacity: lift.value }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.3 * lift.value }] }));
  return (
    <View style={round}>
      <Animated.View style={[StyleSheet.absoluteFill, round, styles.lifted, above]} />
      <View style={[StyleSheet.absoluteFill, round, styles.clip]}>
        <Slab radius={size / 2} />
        <Animated.View style={[{ width: size * 0.38, height: size * 0.38, borderRadius: size / 2, backgroundColor: theme.onSlab }, dot]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  lifted: { boxShadow: '0px 6px 12px -1px rgba(0,0,0,0.34)' },
});
