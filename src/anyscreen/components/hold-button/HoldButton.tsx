import { type Ref, useEffect, useImperativeHandle, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, buzz, readableOn, springs, type, useHover, useTheme } from '../../foundation';
import { filled, ticksPassed } from './hold';

export type HoldButtonHandle = {
  /** Lets the colour run out again, ready for another go. */
  reset: () => void;
};

export type HoldButtonProps = {
  /** What holding it does, for example "Hold to erase". */
  label: string;
  /** What it says once that's done, for example "Erased". */
  doneLabel: string;
  onConfirm: () => void;
  /** How long it has to be held, in milliseconds. */
  duration?: number;
  /** Filled in for you: how much of the key is full, 0 to 1. Use it to move something else along with the hold. */
  progress?: SharedValue<number>;
  /** Read out after the first double tap with a screen reader, which only asks. */
  askAgain?: string;
  /** For something that isn't lost afterwards, such as unlocking. It fills with your colour instead of red. */
  plain?: boolean;
  disabled?: boolean;
  haptics?: boolean;
  ref?: Ref<HoldButtonHandle>;
  style?: StyleProp<ViewStyle>;
};

/**
 * A key that fills with colour while it's held, and only acts once it is full. The further it gets
 * the smaller it is pressed, so the finger knows how close it is without looking.
 */
export function HoldButton({
  label,
  doneLabel,
  onConfirm,
  duration = 1100,
  progress,
  askAgain = 'Double tap again to confirm',
  plain = false,
  disabled = false,
  haptics = true,
  ref,
  style,
}: HoldButtonProps) {
  const theme = useTheme();
  const color = plain ? theme.gloss : theme.bad;
  const { over, hover } = useHover();
  const near = useAnimatedStyle(() => ({ opacity: over.value }));
  const [width, setWidth] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'asked' | 'done'>('ready');

  /** The share of `duration` that is behind us. It runs back when the finger lifts. */
  const held = useSharedValue(0);
  const fill = useDerivedValue(() => filled(held.value));
  const touched = useSharedValue(false);
  /** 0 to 1, how far the finger has the key pressed in. */
  const down = useSharedValue(0);
  const sunk = useDerivedValue(() => down.value * (TOUCH + (DEEP - TOUCH) * fill.value));
  const done = useSharedValue(0);
  const shut = useSharedValue(false);

  useAnimatedReaction(
    () => fill.value,
    (now, before) => {
      if (progress) progress.value = now;
      if (haptics && before !== null && ticksPassed(now) > ticksPassed(before)) buzz('tick');
    },
  );

  const confirmed = () => {
    setPhase('done');
    AccessibilityInfo.announceForAccessibility(doneLabel);
    onConfirm();
  };

  /** Plays the filling from wherever it is now. */
  const run = (to: 0 | 1, full: number) => {
    'worklet';
    const film = {
      duration: full * Math.abs(to - held.value),
      easing: Easing.linear,
      // With reduced motion this would end at once, and a touch would be enough to erase something.
      reduceMotion: ReduceMotion.Never,
    };
    held.value = withTiming(to, film, (finished) => {
      if (!finished || to === 0) return;
      shut.value = true;
      touched.value = false;
      // Let go from the deepest point, it doesn't start from rest: it has been pushing back all along.
      down.value = withSpring(0, { ...springs.pop, velocity: -14 });
      done.value = withSpring(1, springs.settle);
      if (haptics) buzz('confirm');
      scheduleOnRN(confirmed);
    });
  };

  const press = () => {
    'worklet';
    if (touched.value || shut.value) return;
    touched.value = true;
    down.value = withSpring(1, springs.track);
    run(1, duration);
  };

  const letGo = () => {
    'worklet';
    if (!touched.value) return;
    touched.value = false;
    down.value = withSpring(0, springs.settle);
    run(0, duration / 3);
  };

  useImperativeHandle(ref, () => ({
    reset: () => {
      setPhase('ready');
      shut.value = false;
      done.value = withSpring(0, springs.settle);
      run(0, duration / 3);
    },
  }));

  // A second double tap has to follow soon, or it could be meant for something else.
  useEffect(() => {
    if (phase !== 'asked') return;
    const id = setTimeout(() => setPhase('ready'), 4000);
    return () => clearTimeout(id);
  }, [phase]);

  const pan = usePanGesture({
    enabled: !disabled && phase !== 'done',
    // Until then a scroll view can still take the finger away, and the colour runs back out.
    activateAfterLongPress: 160,
    onBegin: press,
    onUpdate: ({ x, y }) => {
      if (x > -DRIFT && x < width + DRIFT && y > -DRIFT && y < HEIGHT + DRIFT) press();
      else letGo();
    },
    onFinalize: letGo,
  });

  const piece = useAnimatedStyle(() => ({ transform: [{ scale: 1 - (0.045 * sunk.value) / DEEP }] }));
  // The colour and its words lie still. What moves is the opening they are seen through.
  const opening = useAnimatedStyle(() => ({ transform: [{ translateX: (fill.value - 1) * width }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - fill.value) * width }] }));
  const before = useAnimatedStyle(() => ({ transform: [{ translateY: -HEIGHT * done.value }] }));
  const after = useAnimatedStyle(() => ({ transform: [{ translateY: HEIGHT * (1 - done.value) }] }));

  const words = (color: string) =>
    [
      { text: label, roll: before },
      { text: doneLabel, roll: after },
    ].map(({ text, roll }) => (
      <Animated.View key={text} style={[styles.words, roll]}>
        <Animated.Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.label, { color }]}>
          {text}
        </Animated.Text>
      </Animated.View>
    ));

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={phase === 'done' ? doneLabel : phase === 'asked' ? `${label}. ${askAgain}` : label}
        accessibilityState={{ disabled: disabled || phase === 'done' }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => {
          if (disabled) return;
          if (phase === 'ready') {
            setPhase('asked');
            AccessibilityInfo.announceForAccessibility(askAgain);
          } else if (phase === 'asked') {
            run(1, 400);
          }
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        {...(disabled ? null : hover)}
        style={[styles.root, style]}
      >
        <Animated.View style={[styles.cap, { backgroundColor: alpha(plain ? theme.ink : color, theme.dark ? 0.18 : 0.1) }, piece]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(plain ? theme.ink : color, 0.05) }, near]} />
          {words(disabled ? theme.faint : plain ? theme.ink : color)}
          {width ? (
            <Animated.View style={[styles.opening, opening]}>
              <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, still]}>{words(readableOn(color))}</Animated.View>
            </Animated.View>
          ) : null}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const HEIGHT = 64;
const RADIUS = 20;
/** How far off the key a finger can wander without losing it. */
const DRIFT = 30;
/** How deep the key goes at the first touch, and just before it's full. */
const TOUCH = 3;
const DEEP = 8;

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', height: HEIGHT, cursor: 'pointer' },
  cap: { height: HEIGHT, borderRadius: RADIUS, borderCurve: 'continuous', overflow: 'hidden' },
  opening: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  words: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
});
