import { useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { clamp, heardAs, play, Roll, roomFor, spring, steppedBy, useTheme } from '../../foundation';
import { advance, pause } from './hold';
import { Key } from './Key';

export type StepperProps = {
  /** What is being counted, for screen readers. */
  label: string;
  value: number;
  /** Called at every step, also while a key is held. */
  onChange: (value: number) => void;
  /** Called once when the finger has left the key. */
  onSettle?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Height of the digits. The keys go along with it, from 36 points across to 64. */
  size?: number;
  /** How the value reads, for example `(kg) => `${kg} kg``. */
  format?: (value: number) => string;
  /** Read out for the two keys. */
  moreLabel?: string;
  lessLabel?: string;
  disabled?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Plus and minus around a number. Hold a key and it runs, faster and faster, and lands on round numbers. */
export function Stepper({
  label,
  value,
  onChange,
  onSettle,
  min = 0,
  max = 99,
  step = 1,
  size = 96,
  format = String,
  moreLabel = 'One more',
  lessLabel = 'One less',
  disabled = false,
  haptics = true,
  style,
}: StepperProps) {
  const theme = useTheme();
  /** While a key is held: the milliseconds until the next step. */
  const [pace, setPace] = useState<number>();
  const lean = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The value steps are counted from. It runs ahead of `value` until the next render. */
  const at = useRef(value);
  /** What to go back to if the touch turns out to be the start of a scroll. */
  const undo = useRef<number | null>(null);
  useEffect(() => {
    at.current = value;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Takes step `n` of a hold, or knocks against the end. Says whether there was anywhere to go. */
  const go = (direction: 1 | -1, n: number) => {
    const next = advance(at.current, direction, n, { min, max, step });
    if (next === at.current) {
      if (haptics) play('stop');
      // Wrapped in a delay, because Reanimated skips a spring that starts at its target.
      lean.value = withDelay(0, withSpring(0, { ...KNOCK, velocity: -direction * (60 + size * 2.4) }));
      return false;
    }
    at.current = next;
    onChange(next);
    if (haptics) play('tick');
    return true;
  };

  const start = (direction: 1 | -1) => {
    clearTimeout(timer.current);
    undo.current = at.current;
    const run = (n: number) => {
      const moving = go(direction, n);
      if (n > 1) {
        undo.current = null;
        setPace(moving ? pause(n) : undefined);
      }
      if (moving) timer.current = setTimeout(run, pause(n), n + 1);
    };
    run(1);
  };

  const stop = (cancelled: boolean) => {
    clearTimeout(timer.current);
    setPace(undefined);
    if (cancelled && undo.current !== null && undo.current !== at.current) {
      at.current = undo.current;
      onChange(at.current);
    }
    undo.current = null;
    onSettle?.(at.current);
  };

  const once = (direction: 1 | -1) => {
    if (!disabled && go(direction, 1)) onSettle?.(at.current);
  };

  const key = clamp(Math.round(size * 0.5 + 22), 36, 64);
  const widest = Math.max(...[min, min + step, max - step, max].map((v) => roomFor(format(v), size)));
  const leaning = useAnimatedStyle(() => ({ transform: [{ translateY: lean.value }] }));
  const keyProps = { size: key, disabled, onUp: stop };
  return (
    <View style={[styles.root, style]}>
      <Key {...keyProps} icon="minus" label={lessLabel} spent={value <= min} onDown={() => start(-1)} onActivate={() => once(-1)} />
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ min, max, now: value, text: format(value) })}
        accessibilityState={{ disabled }}
        aria-disabled={disabled}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy((e) => once(e.nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={{ minWidth: widest + 28 }}
      >
        <Animated.View style={leaning}>
          <Roll
            text={format(value)}
            value={value}
            size={size}
            color={disabled ? theme.faint : theme.ink}
            weight={size < 50 ? '600' : '500'}
            align="center"
            pace={pace}
          />
        </Animated.View>
      </View>
      <Key {...keyProps} icon="plus" label={moreLabel} spent={value >= max} onDown={() => start(1)} onActivate={() => once(1)} />
    </View>
  );
}

/** A number knocking against the end of its range: out in a moment, and back without swinging. */
const KNOCK = spring(0.26, 0.7);

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
