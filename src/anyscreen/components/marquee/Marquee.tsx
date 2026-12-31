import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';

export type MarqueeProps = {
  /** One round of it. It is repeated as often as the width needs. */
  children: ReactNode;
  /** Points a second. Below 0 it runs to the right. */
  speed?: number;
  /** Between two things, and between the end and the next beginning. */
  gap?: number;
  /** Where in the round it begins, from 0 to 1. Lines above each other look better out of step. */
  start?: number;
  /** Seconds until it runs at its own speed again after a push. */
  coast?: number;
  /** What a screen reader says for all of it. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/** A line that runs without end. Put a finger on it and it stands, push it and it coasts back into its own speed. */
export function Marquee({ children, speed = 40, gap = 24, start = 0, coast = 0.7, label, style }: MarqueeProps) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [round, setRound] = useState(0);
  const own = still ? 0 : speed;

  const x = useSharedValue(0);
  const v = useSharedValue(own);
  const held = useSharedValue(false);
  const from = useSharedValue(0);
  useFrameCallback((frame) => {
    if (held.value || !round) return;
    const dt = Math.min(0.05, (frame.timeSincePreviousFrame ?? 16) / 1000);
    v.value = own + (v.value - own) * Math.exp(-dt / coast);
    if (Math.abs(v.value) > 0.5) x.value += v.value * dt;
  });

  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onBegin: () => {
      held.value = true;
      v.value = 0;
      from.value = x.value;
    },
    onUpdate: (e) => {
      x.value = from.value - e.translationX;
    },
    onDeactivate: (e) => {
      v.value = -e.velocityX;
    },
    onFinalize: () => {
      held.value = false;
    },
  });
  const run = useAnimatedStyle(() => ({ transform: [{ translateX: round ? -((((x.value + start * round) % round) + round) % round) : 0 }] }));
  const copies = round ? Math.ceil(width / round) + 1 : 1;
  return (
    <GestureDetector gesture={pan}>
      <View accessible={!!label} accessibilityLabel={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.all, style]}>
        <Animated.View style={[styles.row, run]}>
          {Array.from({ length: copies }, (_, i) => (
            <View
              key={i}
              aria-hidden={i > 0}
              importantForAccessibility={i ? 'no-hide-descendants' : 'auto'}
              accessibilityElementsHidden={i > 0}
              onLayout={i ? undefined : (e) => setRound(e.nativeEvent.layout.width)}
              style={[styles.round, { gap, paddingRight: gap }]}
            >
              {children}
            </View>
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  all: { overflow: 'hidden', userSelect: 'none' },
  // On a phone, a text is never wider than what it lies in, so what it lies in is as wide as any line.
  row: { flexDirection: 'row', width: 20000 },
  round: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
});
