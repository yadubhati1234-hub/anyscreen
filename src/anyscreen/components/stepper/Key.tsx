import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, between, Icon, Slab, springs, useHover, useTheme } from '../../foundation';

type KeyProps = {
  icon: 'plus' | 'minus';
  label: string;
  size: number;
  /** There is no further this way: the key goes flat, but can still be pressed. */
  spent: boolean;
  disabled: boolean;
  onDown: () => void;
  /** `cancelled` when the finger slid off or began to scroll. */
  onUp: (cancelled: boolean) => void;
  /** A double tap with a screen reader. */
  onActivate: () => void;
};

/** A round key. Large ones stand by themselves and are solid, small ones beside a number in a row are quieter. */
export function Key({ icon, label, size, spent, disabled, onDown, onUp, onActivate }: KeyProps) {
  const theme = useTheme();
  const { over, hover } = useHover();
  const small = size < 50;
  const mark = { size: size * (small ? 0.5 : 0.42), weight: small ? 2.6 : 2 };
  const down = useSharedValue(0);
  const lifted = useSharedValue(false);
  const dull = useSharedValue(spent || disabled ? 1 : 0);
  useEffect(() => {
    dull.value = withSpring(spent || disabled ? 1 : 0, springs.settle);
  }, [spent, disabled, dull]);

  const tap = useTapGesture({
    enabled: !disabled,
    maxDuration: 600_000,
    maxDistance: 20,
    onBegin: () => {
      lifted.value = false;
      down.value = withSpring(1, springs.track);
      scheduleOnRN(onDown);
    },
    onActivate: () => {
      lifted.value = true;
    },
    onFinalize: () => {
      down.value = withSpring(0, springs.settle);
      scheduleOnRN(onUp, !lifted.value);
    },
  });

  const key = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.08 * down.value }] }));
  // It gets lighter towards a mouse, and darker under a finger.
  const near = useAnimatedStyle(() => ({ opacity: Math.max(down.value, 0.55 * over.value) * (1 - dull.value) }));
  const matte = useAnimatedStyle(() => ({ opacity: dull.value }));
  const live = useAnimatedStyle(() => ({ opacity: 1 - dull.value }));

  return (
    <GestureDetector gesture={tap}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || spent }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={onActivate}
        {...(disabled ? null : hover)}
        hitSlop={Math.max(0, (48 - size) / 2)}
        style={{ width: size, height: size }}
      >
        <Animated.View style={[styles.disc, key]}>
          {small ? <View style={[styles.disc, { backgroundColor: theme.wash }]} /> : <Slab radius={size / 2} />}
          <Animated.View style={[styles.disc, { backgroundColor: small ? theme.wash : alpha(theme.onSlab, 0.14) }, near]} />
          <Animated.View style={[styles.disc, { backgroundColor: between(theme.raised, theme.ink, 0.06) }, matte]} />
          <View style={styles.icon}>
            <Animated.View style={live}>
              <Icon name={icon} {...mark} color={small ? theme.tint : theme.onSlab} />
            </Animated.View>
            <Animated.View style={[styles.icon, matte]}>
              <Icon name={icon} {...mark} color={theme.faint} />
            </Animated.View>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  disc: { ...StyleSheet.absoluteFill, borderRadius: 999 },
  icon: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
