import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Icon, type IconName, mix, Slab, useTheme } from '../../foundation';
import { BED, rowUp } from './card';

type PickedProps = {
  /** What was picked, and what the button shows otherwise. */
  icon: IconName | null;
  rest: IconName;
  size: number;
  row: SharedValue<number>;
  /** 0 on its row, 1 as the button. */
  flight: SharedValue<number>;
  /** 1 once the button has its own icon again. */
  back: SharedValue<number>;
};

/** The icon that was picked. It drops into the button, becomes it, and says for a moment what was done. */
export function Picked({ icon, rest, size, row, flight, back }: PickedProps) {
  const theme = useTheme();
  const drop = useAnimatedStyle(() => ({
    opacity: row.value < 0 ? 0 : 1,
    transform: [{ translateY: -rowUp(Math.max(row.value, 0), size) * (1 - Math.min(flight.value, 1)) }, { scale: mix(BED / size, 1, flight.value) }],
  }));
  const done = useAnimatedStyle(() => ({ opacity: 1 - back.value, transform: [{ scale: 1 - 0.5 * back.value }] }));
  const own = useAnimatedStyle(() => ({ opacity: back.value, transform: [{ rotate: `${(back.value - 1) * 90}deg` }, { scale: 0.5 + 0.5 * back.value }] }));
  return (
    <Animated.View style={[styles.round, { left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size / 2 }, drop]}>
      <Slab radius={size / 2} />
      {icon ? (
        <Animated.View style={done}>
          <Icon name={icon} size={size * 0.44} color={theme.onSlab} />
        </Animated.View>
      ) : null}
      <View style={styles.over}>
        <Animated.View style={own}>
          <Icon name={rest} size={size * 0.44} color={theme.onSlab} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  round: { position: 'absolute', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  over: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
