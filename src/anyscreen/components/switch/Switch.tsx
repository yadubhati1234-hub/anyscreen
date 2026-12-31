import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, ltr, play, Slab, spring, springs, useHover, useTheme, useTones } from '../../foundation';
import { Bead } from './Bead';
import { beadAt, landing, shapeAt, sideOf, TOP } from './ridge';

export type SwitchProps = {
  value: boolean;
  /**
   * Called when it is tapped, or let go on the other side. Return a promise and the bead waits on the ridge until it
   * is kept. If it is broken, the bead falls back.
   */
  onChange: (value: boolean) => Promise<unknown> | void;
  /** What it turns on, for example "Dark page". Read out by VoiceOver and TalkBack. */
  label: string;
  disabled?: boolean;
  /** Its height. It is 1.8 times as wide. */
  size?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** On and off: a bead in a slot, with a ridge in the middle that it has to be pushed over. */
export function Switch({ value, onChange, label, disabled = false, size = 34, haptics = true, style }: SwitchProps) {
  const theme = useTheme();
  const tones = useTones();
  const still = useReducedMotion();
  const slot = Math.round(size * 1.8);
  const gap = Math.max(2, Math.round(size * 0.09));
  const bead = size - 2 * gap;
  const travel = slot - bead - 2 * gap;

  /** How far it has been pushed, by a finger or by a spring, from 0 (off) to 1 (on). */
  const push = useSharedValue(value ? 1 : 0);
  const side = useSharedValue(value ? 1 : 0);
  /** What is left of the jump over the ridge. */
  const slip = useSharedValue(0);
  const at = useDerivedValue(() => beadAt(push.value, side.value) + slip.value);
  /** Runs after the bead. How far it is behind says how fast the bead is going. */
  const tail = useSharedValue(value ? 1 : 0);
  const press = useSharedValue(0);
  const { over, hover } = useHover();
  const start = useSharedValue(0);
  const touch = useSharedValue({ x: 0, y: 0, dragged: false, down: false });
  /** Only what the person does clicks. */
  const byHand = useSharedValue(false);

  const waiting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [asked, ask] = useReducer((n: number) => n + 1, 0);

  const fallTo = useCallback(
    (to: number, velocity = 0) => {
      'worklet';
      push.value = withSpring(to, velocity ? { ...springs.settle, velocity } : FALL, (there) => {
        if (there) byHand.value = false;
      });
    },
    [push, byHand],
  );

  // Its place is always the one `value` says, also when the app doesn't go along with a tap.
  useEffect(() => {
    if (!waiting.current) fallTo(value ? 1 : 0);
  }, [value, asked, fallTo]);

  const change = async (next: boolean) => {
    if (waiting.current) return;
    const answer = next === value ? undefined : onChange(next);
    if (answer) {
      waiting.current = true;
      setBusy(true);
      // Up against the ridge from the side it is on, sliding back a little and trying again.
      const near = side.value ? 1 - TOP + 0.01 : TOP - 0.01;
      const back = side.value ? 0.46 : 0.54;
      const up = withSpring(near, { ...FALL, overshootClamping: true });
      push.value = still
        ? near
        : withSequence(up, withRepeat(withTiming(back, { duration: 520, easing: Easing.inOut(Easing.quad) }), -1, true));
      try {
        await answer;
      } catch {
        if (haptics) play('refuse');
        AccessibilityInfo.announceForAccessibility(`${label}, ${value ? 'on' : 'off'}`);
      }
      waiting.current = false;
      setBusy(false);
    }
    ask();
  };

  useAnimatedReaction(
    () => sideOf(push.value, side.value),
    (now) => {
      if (now === side.value) return;
      // It is let go at the top, and falls to where the push already is.
      slip.value = beadAt(push.value, side.value) + slip.value - beadAt(push.value, now);
      slip.value = withSpring(0, DROP);
      side.value = now;
      if (byHand.value && haptics) buzz('notch');
    },
  );
  useAnimatedReaction(
    () => at.value,
    (now) => {
      tail.value = withSpring(now, springs.track);
    },
  );

  const pan = usePanGesture({
    enabled: !disabled && !busy,
    activeOffsetX: [-3, 3],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      byHand.value = true;
      press.value = withSpring(1, springs.track);
      touch.value = { x: e.x, y: e.y, dragged: false, down: true };
    },
    onActivate: (e) => {
      cancelAnimation(push);
      start.value = push.value - e.translationX / travel;
      touch.value = { ...touch.value, dragged: true };
    },
    onUpdate: (e) => {
      push.value = start.value + e.translationX / travel;
    },
    onDeactivate: (e) => {
      const velocity = e.canceled ? 0 : e.velocityX / travel;
      const to = landing(push.value, velocity, side.value);
      fallTo(to, clamp(velocity, -14, 14));
      scheduleOnRN(change, to === 1);
    },
    onFinalize: (e) => {
      press.value = withSpring(0, springs.settle);
      const { x, y, dragged, down } = touch.value;
      touch.value = { ...touch.value, down: false };
      if (!down || dragged || Math.hypot(e.x - x, e.y - y) > 8) return;
      fallTo(value ? 0 : 1);
      scheduleOnRN(change, !value);
    },
  });

  const box = useDerivedValue(() => {
    const now = at.value;
    const lean = clamp(push.value, 0, 1) - now + (now - tail.value) * 0.8;
    return shapeAt(now, lean + Math.max(press.value, 0.6 * over.value) * (now < 0.5 ? 0.1 : -0.1), { slot, bead, gap });
  });
  const rolling = useAnimatedStyle(() => ({
    transform: [{ translateX: box.value.left + (box.value.width - bead) / 2 }, { scaleX: box.value.width / bead }],
  }));
  // It fills behind the bead, and what is in it stands still while the edge moves.
  const edge = useDerivedValue(() => {
    const now = clamp(at.value, 0, 1);
    // At the top the edge of the fill and the edge between the bead's halves are one line, however far it is stretched.
    const off = box.value.left + box.value.width / 2 - (gap + bead / 2 + now * travel);
    return (now - 1) * slot + off * Math.sin(Math.PI * now);
  });
  const filled = useAnimatedStyle(() => ({ transform: [{ translateX: edge.value }] }));
  const against = useAnimatedStyle(() => ({ transform: [{ translateX: -edge.value }] }));

  const round = { width: slot, height: size, borderRadius: size / 2 };
  return (
    <GestureDetector gesture={pan}>
      <View
        {...(disabled || busy ? null : hover)}
        accessible
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled, busy }}
        aria-checked={value}
        aria-disabled={disabled}
        aria-busy={busy}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => {
          if (!disabled) change(!value);
        }}
        hitSlop={Math.max(0, (44 - size) / 2)}
        style={[round, ltr, styles.root, disabled && styles.off, style]}
      >
        <View style={[round, styles.slot, { backgroundColor: tones.grey(theme.dark ? 0.36 : 0.9) }]}>
          <Animated.View style={[styles.fill, { width: slot, height: size }, filled]}>
            <Animated.View style={[round, against]}>
              <Slab radius={size / 2} />
            </Animated.View>
          </Animated.View>
          <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, boxShadow: theme.dark ? MILLED.dark : MILLED.light }]} />
        </View>
        <Animated.View style={[styles.bead, { top: gap, width: bead, height: bead, borderRadius: bead / 2 }, rolling]}>
          <Bead size={bead} at={at} off="#ffffff" on={theme.onSlab} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** A tap pushes it just hard enough that it can be seen to slow down before the ridge. */
const FALL = spring(0.36, 0.86);
/** Down the far side: faster than any push, and it doesn't ring. */
const DROP = spring(0.2, 0.9);

const MILLED = {
  light: 'inset 0px 0px 0px 0.5px rgba(0,0,0,0.05)',
  dark: 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.06)',
};

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none', cursor: 'pointer' },
  off: { opacity: 0.38 },
  slot: { overflow: 'hidden' },
  fill: { position: 'absolute', overflow: 'hidden' },
  bead: { position: 'absolute', left: 0, boxShadow: '0px 0px 0.5px 0.5px rgba(0,0,0,0.05), 0px 1px 1px rgba(0,0,0,0.06), 0px 3px 8px rgba(0,0,0,0.16)' },
});
