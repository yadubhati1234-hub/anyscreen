import { useEffect } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, gradient, ltr, rubber, spring, springs, useHover, useTones } from '../../foundation';
import { Disc } from './Disc';
import { Clouds, Stars } from './Scene';
import { dipAt, DISC, EDGE, landing, WAY, WIDE } from './sky';

export type DaySwitchProps = {
  night: boolean;
  /** Called when it is tapped, or let go on the other side. */
  onChange: (night: boolean) => void;
  /** Its height. It is 2.2 times as wide. */
  size?: number;
  label?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A window on the sky. The sun crosses it, by a tap or by hand, and the moon slides over it on the way. */
export function DaySwitch({ night, onChange, size = 36, label = 'Dark mode', haptics = true, style }: DaySwitchProps) {
  const { at } = useTones();
  const { over, hover } = useHover();
  const unit = size / 100;
  /** 0 by day, 1 by night. */
  const t = useSharedValue(night ? 1 : 0);
  const press = useSharedValue(0);
  const start = useSharedValue(0);
  const touch = useSharedValue({ x: 0, y: 0, dragged: false, down: false });
  useEffect(() => {
    t.value = withSpring(night ? 1 : 0, CROSS);
  }, [night, t]);

  const change = (to: boolean) => {
    if (to !== night) onChange(to);
  };
  const send = (to: number, velocity = 0) => {
    'worklet';
    t.value = withSpring(to, { ...CROSS, velocity });
    if (haptics) buzz('land');
    scheduleOnRN(change, to === 1);
  };
  const pan = usePanGesture({
    activeOffsetX: [-3, 3],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      press.value = withSpring(1, springs.track);
      touch.value = { x: e.x, y: e.y, dragged: false, down: true };
    },
    onActivate: (e) => {
      cancelAnimation(t);
      start.value = t.value - e.translationX / (WAY * unit);
      touch.value = { ...touch.value, dragged: true };
    },
    onUpdate: (e) => {
      t.value = rubber(start.value + e.translationX / (WAY * unit), 0, 1, 0.06);
    },
    onDeactivate: (e) => {
      const speed = e.canceled ? 0 : e.velocityX / (WAY * unit);
      send(landing(t.value, speed), clamp(speed, -10, 10));
    },
    onFinalize: (e) => {
      press.value = withSpring(0, springs.settle);
      const { x, y, dragged, down } = touch.value;
      touch.value = { ...touch.value, down: false };
      if (!down || dragged || Math.hypot(e.x - x, e.y - y) > 8) return;
      send(night ? 0 : 1);
    },
  });

  const dark = useAnimatedStyle(() => ({ opacity: clamp(t.value, 0, 1) }));
  // Under a finger it already leans towards the other side, and under a mouse a little less.
  const moving = useAnimatedStyle(() => {
    const lean = (0.05 * press.value + 0.025 * over.value * (1 - press.value)) * (1 - 2 * clamp(t.value, 0, 1));
    return { transform: [{ translateX: (EDGE + WAY * (t.value + lean)) * unit }, { translateY: (EDGE + 3 * dipAt(t.value)) * unit }] };
  });
  const box = { width: size * WIDE, height: size, borderRadius: size / 2 };

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: night }}
        aria-checked={night}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => onChange(!night)}
        hitSlop={Math.max(0, (44 - size) / 2)}
        {...hover}
        style={[box, ltr, styles.root, style]}
      >
        <View style={[box, styles.sky, gradient(`linear-gradient(180deg, ${at(0.6)} 0%, ${at(0.82)} 100%)`)]}>
          <Animated.View style={[StyleSheet.absoluteFill, gradient(`linear-gradient(180deg, ${at(0.13)} 0%, ${at(0.3)} 100%)`), dark]} />
          <Stars t={t} unit={unit} />
          <Animated.View style={[styles.disc, moving]}>
            {/* The light round it, in three rings. */}
            {[1.5, 2.05, 2.65].map((wide) => (
              <View key={wide} style={[styles.ring, { width: DISC * unit * wide, height: DISC * unit * wide, borderRadius: DISC * unit * wide, left: (DISC * unit * (1 - wide)) / 2, top: (DISC * unit * (1 - wide)) / 2 }]} />
            ))}
          </Animated.View>
          <Clouds t={t} unit={unit} />
          <Animated.View style={[styles.disc, moving]}>
            <Disc size={DISC * unit} t={t} />
          </Animated.View>
          {/* The window is cut into the page, so its upper edge throws a shadow on the sky. */}
          <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, boxShadow: `inset 0px ${2.5 * unit}px ${7 * unit}px rgba(0,0,0,0.3), inset 0px 0px 0px 0.5px rgba(0,0,0,0.14)` }]} />
        </View>
      </View>
    </GestureDetector>
  );
}

/** Across the whole sky, and a touch too far. */
const CROSS = spring(0.55, 0.8);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none', cursor: 'pointer' },
  sky: { overflow: 'hidden' },
  disc: { position: 'absolute', left: 0, top: 0 },
  ring: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.13)' },
});
