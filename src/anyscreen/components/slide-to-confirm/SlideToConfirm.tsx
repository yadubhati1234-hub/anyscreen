import { memo, type Ref, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, gradient, Icon, isDark, Lacquer, ltr, mod, play, resist, rubber, shade, spring, springs, type Tones, type, useHover, useTheme, useTones } from '../../foundation';
import { BY_HAND, FALL, slip } from './bolt';

export type SlideToConfirmHandle = {
  /** Sends the bolt back to the start, ready to be used again. */
  reset: () => void;
};

export type SlideToConfirmProps = {
  /** Written in the channel, for example "Slide to pay". */
  label: string;
  /** What it says once it has gone through, for example "Paid". */
  doneLabel: string;
  /** Called when the bolt has landed. Return a promise and it shows that it is working. If that rejects, the bolt comes back. */
  onConfirm: () => Promise<void> | void;
  /** Read out after the first double tap with a screen reader, which only asks. */
  askAgain?: string;
  disabled?: boolean;
  haptics?: boolean;
  ref?: Ref<SlideToConfirmHandle>;
  style?: StyleProp<ViewStyle>;
};

/**
 * A porcelain bolt in a lacquer channel, for things that cost money or can't be undone. It has to be
 * taken nearly all the way by hand, and then it shoots home by itself like the bolt on a door.
 */
export function SlideToConfirm({
  label,
  doneLabel,
  onConfirm,
  askAgain = 'Double tap again to confirm',
  disabled = false,
  haptics = true,
  ref,
  style,
}: SlideToConfirmProps) {
  const theme = useTheme();
  const { at: tone } = useTones();
  const light = useMemo(() => lightOf(tone), [tone]);
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'asked' | 'working' | 'done'>('ready');
  const attempt = useRef(0);
  const travel = width - 2 * GAP - BOLT;
  const catchAt = travel * BY_HAND;

  /** Where the hand or a spring has the bolt, in points from its start, and what is left of a throw. */
  const at = useSharedValue(0);
  const thrown = useSharedValue(0);
  const x = useDerivedValue(() => at.value + thrown.value);
  const held = useSharedValue(false);
  /** Where the finger was on the screen when it took hold, less where the bolt was. */
  const grip = useSharedValue(0);
  /** The bolt has gone home, and stays there whatever the hand does. */
  const shut = useSharedValue(false);
  const lean = useSharedValue(0);
  const knock = useSharedValue(0);
  const press = useSharedValue(0);
  /** One round of the arrow, out of its dish on the right and in again on the left, is 0 to 1. */
  const arrow = useSharedValue(0);
  const done = useSharedValue(0);
  const wordWidth = useSharedValue(0);

  const open = () => {
    attempt.current++;
    setPhase('ready');
    shut.value = false;
    at.value = withSpring(0, FALL);
    done.value = withSpring(0, springs.settle);
  };
  useImperativeHandle(ref, () => ({ reset: open }));

  const work = async () => {
    const mine = ++attempt.current;
    setPhase('working');
    arrow.value = 0;
    arrow.value = withRepeat(withTiming(1, ROUND), -1, false, undefined, ReduceMotion.Never);
    try {
      await onConfirm();
      if (mine !== attempt.current) return;
      setPhase('done');
      done.value = withSpring(1, springs.settle);
      if (haptics) play('confirm');
      AccessibilityInfo.announceForAccessibility(doneLabel);
    } catch {
      if (mine !== attempt.current) return;
      if (haptics) play('refuse');
      open();
    }
    arrow.value = withSpring(1, springs.settle);
  };

  const shoot = (velocity: number) => {
    'worklet';
    shut.value = true;
    // Ending the spring where it crosses the end is what makes the bolt land instead of arrive.
    const pull = { ...(at.value < catchAt ? FALL : SHOOT), velocity, overshootClamping: true };
    at.value = withSpring(travel, pull, (landed) => {
      if (!landed) return;
      knock.value = withDelay(0, withSpring(0, { ...KNOCK, velocity: 150 }));
      if (haptics) buzz('stop');
      scheduleOnRN(work);
    });
  };

  // Reanimated drops a speed that points away from the target, so a throw gets a spring of its own,
  // starting from rest. Added to the one that falls back, they move as one spring let go at that speed.
  const toss = (velocity: number) => {
    'worklet';
    thrown.value = withDelay(0, withSpring(0, { ...FALL, velocity }));
  };

  const release = (velocity: number) => {
    'worklet';
    if (!held.value) return;
    held.value = false;
    press.value = withSpring(0, springs.settle);
    lean.value = withSpring(0, springs.settle);
    if (shut.value) return;
    if (velocity) toss(slip(velocity, at.value, catchAt));
    at.value = withSpring(0, FALL);
  };

  // Towards a mouse it moves a little the way it wants to go.
  const { over, hover } = useHover();
  const nudge = useDerivedValue(() => 5 * over.value * (1 - press.value) * (1 - clamp(x.value / 40, 0, 1)));

  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-4, 4],
    failOffsetY: [-14, 14],
    onBegin: (e) => {
      const here = x.value;
      if (Math.abs(e.x - GAP - BOLT / 2 - here) > BOLT / 2 + REACH) return;
      held.value = true;
      press.value = withSpring(1, springs.track);
      grip.value = e.absoluteX - here;
      if (shut.value) return;
      thrown.value = 0;
      at.value = here;
    },
    onActivate: () => {
      if (held.value && !shut.value && haptics) buzz('grab');
    },
    onUpdate: (e) => {
      if (!held.value) return;
      if (shut.value) {
        // Once it has landed, a hand that keeps pulling drags the whole piece along.
        if (at.value < travel) grip.value = e.absoluteX - travel;
        lean.value = resist(e.absoluteX - grip.value - travel, GIVE);
        return;
      }
      const to = e.absoluteX - grip.value;
      if (to < catchAt) at.value = rubber(to, 0, travel, GIVE);
      else shoot(e.velocityX);
    },
    onDeactivate: (e) => release(e.canceled ? 0 : e.velocityX),
    onFinalize: () => release(0),
  });
  // A tap makes the bolt hop, which shows what it does better than a hint would.
  const tap = useTapGesture({
    enabled: !disabled,
    maxDistance: 8,
    onActivate: () => {
      if (!shut.value) toss(HOP);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const piece = useAnimatedStyle(() => ({ transform: [{ translateX: lean.value + knock.value + Math.min(0, x.value) }] }));
  const bolt = useAnimatedStyle(() => ({ transform: [{ translateX: clamp(x.value + nudge.value, 0, travel) }] }));
  // Its square end is always hidden behind the middle of the bolt.
  const opening = useAnimatedStyle(() => ({ transform: [{ translateX: clamp(x.value + nudge.value, 0, travel) + BOLT / 2 }] }));
  const dish = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.06 * press.value }] }));
  const running = useAnimatedStyle(() => {
    const round = mod(arrow.value, 1);
    const away = (round < 0.5 ? round : round - 1) * 2;
    return {
      opacity: still ? 1 - 0.75 * Math.abs(away) : 1,
      transform: [{ translateX: ((still ? 0 : away) + done.value * 2) * OUT }],
    };
  });
  const drawn = useAnimatedProps(() => ({ strokeDashoffset: TICK * (1 - clamp(done.value * 1.25 - 0.25, 0, 1)) }));
  // The word waits under the bolt and comes out to the left. It stands still on the bed while the
  // opening it is in moves with the bolt, so on the way back the bolt runs over it.
  const word = useAnimatedStyle(() => ({
    opacity: done.value > 0.02 ? 1 : 0,
    transform: [{ translateX: (1 - done.value) * (wordWidth.value + 24) + travel - clamp(x.value, 0, travel) }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        {...(disabled ? null : hover)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={phase === 'done' ? doneLabel : phase === 'asked' ? `${label}. ${askAgain}` : label}
        accessibilityState={{ busy: phase === 'working', disabled: disabled || phase === 'done' }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => {
          if (disabled) return;
          if (phase === 'ready') {
            setPhase('asked');
            AccessibilityInfo.announceForAccessibility(askAgain);
          } else if (phase === 'asked') {
            shoot(0);
          }
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.root, ltr, style]}
      >
        <Animated.View style={[styles.piece, !theme.dark && { boxShadow: SHADOW }, piece]}>
          <Channel />
          <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.label, styles.label, { color: theme.onGloss }, disabled && styles.off]}>
            {label}
          </Text>
          <View style={styles.bed}>
            <Animated.View style={[styles.opening, light.bed, opening]}>
              <Animated.Text
                maxFontSizeMultiplier={1.4}
                numberOfLines={1}
                onLayout={(e) => {
                  wordWidth.value = e.nativeEvent.layout.width;
                }}
                style={[type.label, styles.word, { color: tone(0.2) }, word]}
              >
                {doneLabel}
              </Animated.Text>
            </Animated.View>
            <View style={styles.shade} />
          </View>
          <Animated.View style={[styles.bolt, light.bolt, bolt]}>
            <Animated.View style={[styles.dish, light.dish, dish]}>
              <Animated.View style={running}>
                <Icon name="arrow-right" size={26} weight={2.25} color={tone(disabled ? 0.75 : 0.2)} />
              </Animated.View>
              <Svg width={26} height={26} viewBox="0 0 24 24" style={styles.tick}>
                <AnimatedPath
                  d="M4 12.5 9.5 18 20 6.5"
                  fill="none"
                  stroke={tone(0.2)}
                  strokeWidth={2.5}
                  strokeDasharray={[TICK, TICK]}
                  animatedProps={drawn}
                />
              </Svg>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** The solid piece, and the slot cut into it. */
const Channel = memo(function Channel() {
  const { gloss } = useTheme();
  const { at } = useTones();
  return (
    <View style={StyleSheet.absoluteFill}>
      <Lacquer radius={HEIGHT / 2} />
      <View style={[styles.slot, isDark(gloss) ? SLOT : slotIn(gloss, at)]} />
    </View>
  );
});

const AnimatedPath = Animated.createAnimatedComponent(Path);

const HEIGHT = 72;
const GAP = 6;
const BOLT = HEIGHT - 2 * GAP;
/** How far outside the bolt a finger can still take hold of it. */
const REACH = 14;
/** The most the whole piece moves when it is pulled past an end. */
const GIVE = 9;
/** From the middle of the dish to where the arrow is out of sight. */
const OUT = 40;
/** The length of the tick, for drawing it. */
const TICK = 23.4;
/** The speed a tap gives the bolt, enough to jump 13 points. */
const HOP = 400;
/** Hardly damped, so that the bolt is still speeding up when it hits the end. */
const SHOOT = spring(0.34, 0.2);
/** Short and stiff: a heavy piece on a table that has been hit from inside. */
const KNOCK = spring(0.24, 0.42);
/** It leaves fast and comes in slowly, so the first round looks flung on by the landing. */
const ROUND = { duration: 1000, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.Never };

const SHADOW = '0px 1px 2px rgba(0,0,0,0.28), 0px 8px 16px -6px rgba(0,0,0,0.26), 0px 24px 36px -18px rgba(0,0,0,0.42)';
const SLOT = {
  ...gradient('linear-gradient(180deg, #000000 0%, #040404 55%, #141414 100%)'),
  boxShadow: 'inset 0px 2px 3px #000000',
};
/** In a colour the slot is cut into the same piece: a shade deeper, and lit from below like the black one. */
const slotIn = (gloss: string, at: Tones['at']) => ({
  // White gets its shade from the theme's hue.
  ...gradient(
    gloss === '#ffffff'
      ? `linear-gradient(180deg, ${at(0.92)} 0%, ${at(0.95)} 55%, ${at(0.97)} 100%)`
      : `linear-gradient(180deg, ${shade(gloss, -0.1)} 0%, ${shade(gloss, -0.05)} 55%, ${shade(gloss, 0.04)} 100%)`,
  ),
  boxShadow: 'inset 0px 2px 4px rgba(0,0,0,0.22), inset 0px 0px 0px 0.5px rgba(0,0,0,0.1)',
});
/** Light things in the slot, in the hue of the theme: the bed under the bolt, the bolt, and the dish in it. */
const lightOf = (at: Tones['at']) => ({
  bed: gradient(`linear-gradient(180deg, ${at(0.93)} 0%, ${at(0.98)} 45%, ${at(1)} 100%)`),
  bolt: gradient(`linear-gradient(180deg, ${at(1)} 0%, ${at(0.985)} 46%, ${at(0.93)} 100%)`),
  dish: gradient(`linear-gradient(180deg, ${at(0.91)} 0%, ${at(0.97)} 40%, ${at(1)} 100%)`),
});

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', cursor: 'pointer' },
  piece: { height: HEIGHT, borderRadius: HEIGHT / 2, justifyContent: 'center' },
  slot: { position: 'absolute', inset: GAP - 1, borderRadius: BOLT / 2 + 1 },
  label: { position: 'absolute', left: GAP + BOLT + 20, right: 28 },
  off: { opacity: 0.4 },
  bed: { position: 'absolute', inset: GAP, borderRadius: BOLT / 2, overflow: 'hidden' },
  opening: { position: 'absolute', top: 0, bottom: 0, left: '-100%', width: '100%', overflow: 'hidden', justifyContent: 'center' },
  shade: {
    ...StyleSheet.absoluteFill,
    borderRadius: BOLT / 2,
    boxShadow: 'inset 0px 2px 4px rgba(0,0,0,0.26), inset 0px 0px 0px 0.5px rgba(0,0,0,0.16)',
  },
  word: { position: 'absolute', right: BOLT / 2 + 18, maxWidth: '70%' },
  bolt: {
    position: 'absolute',
    left: GAP,
    top: GAP,
    width: BOLT,
    height: BOLT,
    borderRadius: BOLT / 2,
    boxShadow:
      '0px 0px 0px 0.5px rgba(0,0,0,0.2), 0px 1px 1px rgba(0,0,0,0.28), 0px 4px 9px rgba(0,0,0,0.36), inset 0px 1px 0px #ffffff, inset 0px -1px 0px rgba(0,0,0,0.12)',
  },
  dish: {
    position: 'absolute',
    inset: 6,
    borderRadius: BOLT / 2 - 6,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 'inset 0px 1.5px 2px rgba(0,0,0,0.2), 0px 1px 0px #ffffff',
  },
  tick: { position: 'absolute' },
});
