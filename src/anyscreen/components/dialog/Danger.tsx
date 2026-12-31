import { useState } from 'react';
import { type GestureResponderEvent, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha, readableOn, spring, springs, type, useTheme } from '../../foundation';

type DangerProps = {
  label: string;
  /** Gives a promise if it takes a while. */
  onPress: () => unknown;
  disabled: boolean;
  /** 0 to 1, how much of the lacquer is here. The safe action steps back by as much. */
  struck: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
};

/**
 * The action that can't be undone. It lies there as plain as any other, and turns to lacquer from where the finger
 * is, for as long as the finger is there: what's about to happen shows before it does.
 */
export function Danger({ label, onPress, disabled, struck, style }: DangerProps) {
  const theme = useTheme();
  const [box, setBox] = useState({ width: 0, height: HEIGHT });
  const [waiting, setWaiting] = useState(false);
  const x = useSharedValue(0);
  const y = useSharedValue(HEIGHT / 2);
  const across = box.width * 2 + 40;

  const strike = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    if (struck.value < 0.05) {
      x.value = locationX || box.width / 2;
      y.value = locationY || box.height / 2;
    }
    struck.value = withSpring(1, FLOOD);
  };
  const drain = () => {
    struck.value = withSpring(0, springs.settle);
  };

  // A round opening grows out of the finger. What is seen through it lies still, so it undoes the growing.
  const opening = useAnimatedStyle(() => ({
    opacity: struck.value > 0.02 ? 1 : 0,
    transform: [{ translateX: x.value - across / 2 }, { translateY: y.value - across / 2 }, { scale: Math.max(0.02, struck.value) }],
  }));
  const still = useAnimatedStyle(() => ({ transform: [{ scale: 1 / Math.max(0.02, struck.value) }] }));
  const placed = useAnimatedStyle(() => ({ transform: [{ translateX: across / 2 - x.value }, { translateY: across / 2 - y.value }] }));
  const piece = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.02 * struck.value }] }));

  const words = (color: string) => (
    <Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={[type.label, styles.label, { color }]}>
      {label}
    </Text>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: waiting }}
      aria-busy={waiting}
      disabled={disabled}
      onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      onPressIn={strike}
      onPressOut={() => {
        if (!waiting) drain();
      }}
      onPress={() => {
        const result = onPress();
        if (!(result instanceof Promise)) return;
        // It stays full until the answer is there.
        setWaiting(true);
        struck.value = withSpring(1, FLOOD);
        const over = () => {
          setWaiting(false);
          drain();
        };
        result.then(over, (error: unknown) => {
          over();
          throw error;
        });
      }}
      style={style}
    >
      <Animated.View pointerEvents="none" style={[styles.key, { backgroundColor: alpha(theme.bad, theme.dark ? 0.2 : 0.08) }, piece]}>
        {words(theme.bad)}
        {box.width > 0 ? (
          <Animated.View style={[styles.opening, { width: across, height: across, borderRadius: across / 2 }, opening]}>
            <Animated.View style={[StyleSheet.absoluteFill, still]}>
              <Animated.View style={[styles.face, box, placed]}>
                <View style={styles.clip}>
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bad }]} />
                </View>
                {words(readableOn(theme.bad))}
              </Animated.View>
            </Animated.View>
          </Animated.View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const HEIGHT = 58;
/** The same as a large `Button`, and the card's radius less the gap around it. */
const RADIUS = 20;
/** Quick enough to be all there in a tap of a tenth of a second or so, slow enough to see where it comes from. */
const FLOOD = spring(0.26, 1);

const styles = StyleSheet.create({
  key: { minHeight: HEIGHT, borderRadius: RADIUS, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  label: { lineHeight: 22, paddingHorizontal: 12, textAlign: 'center', includeFontPadding: false },
  opening: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  face: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  clip: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
});
