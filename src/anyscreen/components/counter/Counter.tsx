import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { ltr, useTheme } from '../../foundation';
import { wheelAt } from './wheels';

export type CounterProps = {
  value: number;
  /** Where it begins when it first appears. The same as `value`, and it simply stands there. */
  from?: number;
  size: number;
  /** Digits after the point. */
  decimals?: number;
  /** Between thousands. */
  separator?: string;
  point?: string;
  /** Written before and after the number, for example "€" or " km". */
  before?: string;
  after?: string;
  weight?: TextStyle['fontWeight'];
  color?: string;
  /** Milliseconds for a change. Unless you say, longer for a bigger one, up to 2.4 seconds. */
  duration?: number;
  /** Milliseconds to wait first, to let several start one after another. */
  delay?: number;
  /** What it counts, for screen readers. A new value is then read out. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/** 0 to 9 and 0 again, so that a wheel can run on past nine. */
const DIGITS = Array.from({ length: 11 }, (_, i) => i % 10).join('\n');

/** A number that counts to its next value on wheels, as in an old gas meter: each wheel is pushed on by the one beside it. */
export const Counter = memo(function Counter({
  value,
  from = value,
  size,
  decimals = 0,
  separator = ',',
  point = '.',
  before,
  after,
  weight = '700',
  color,
  duration,
  delay = 0,
  label,
  style,
}: CounterProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const unit = 10 ** decimals;
  const goal = Math.round(value * unit);
  /** In units of the last digit. */
  const now = useSharedValue(still ? goal : Math.round(from * unit));
  const last = useRef(Math.round(from * unit));
  useEffect(() => {
    if (last.current === goal) return;
    const far = Math.abs(goal - last.current);
    last.current = goal;
    now.value = withDelay(delay, withTiming(goal, { duration: duration ?? Math.min(2400, 500 + 330 * Math.log10(far + 1)), easing: Easing.bezier(0.16, 0.6, 0.1, 1) }));
  }, [goal, delay, duration, now]);

  const spoken = `${before ?? ''}${value.toFixed(decimals)}${after ?? ''}`;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else if (label) AccessibilityInfo.announceForAccessibility(`${label}, ${spoken}`);
  }, [spoken, label]);

  // Room for the longest number it passes on the way.
  const [most, setMost] = useState(Math.max(Math.abs(goal), Math.abs(Math.round(from * unit))));
  if (Math.abs(goal) > most) setMost(Math.abs(goal));
  const places = Math.max(decimals + 1, String(most).length);
  const font = useMemo<TextStyle>(
    () => ({ fontSize: size, lineHeight: Math.round(size * LEADING), fontWeight: weight, color: color ?? theme.ink, fontVariant: ['tabular-nums'] }),
    [size, weight, color, theme.ink],
  );
  const shared = { now, goal, size, font };
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label ? `${label}, ${spoken}` : spoken} style={[styles.row, ltr, style]}>
      {before ? <Text allowFontScaling={false} style={[styles.still, font]}>{before}</Text> : null}
      {Array.from({ length: places }, (_, i) => {
        const place = places - 1 - i;
        const whole = place - decimals;
        return [
          <Wheel key={place} {...shared} place={place} least={decimals} />,
          whole > 0 && whole % 3 === 0 && separator ? <Mark key={`s${place}`} now={now} size={size} font={font} place={place} text={separator} /> : null,
          whole === 0 && decimals > 0 ? <Mark key="point" now={now} size={size} font={font} place={0} text={point} /> : null,
        ];
      })}
      {after ? <Text allowFontScaling={false} style={[styles.still, font]}>{after}</Text> : null}
    </View>
  );
});

type WheelProps = { now: SharedValue<number>; goal: number; place: number; size: number; font: TextStyle };

function Wheel({ now, goal, place, least, size, font }: WheelProps & { least: number }) {
  const line = Math.round(size * LEADING);
  const turn = useAnimatedStyle(() => ({ transform: [{ translateY: -wheelAt(Math.abs(now.value), place, Math.abs(goal - now.value)) * line }] }));
  // Noughts in front of a number aren't there. The wheel opens up as the first one comes round.
  const room = useAnimatedStyle(() => {
    const seen = place <= least ? 1 : Math.min(1, Math.max(0, Math.abs(now.value) / 10 ** place - 0.9) * 10);
    return { width: size * WIDTH * seen, opacity: seen };
  });
  return (
    <Animated.View style={[{ height: line, overflow: 'hidden' }, room]}>
      <Animated.View style={turn}>
        {/* On a phone, a text gets no taller than the view around it unless it is told to, and shows no more than that. */}
        <Text allowFontScaling={false} style={[styles.digits, font, { width: size * WIDTH, height: line * 11 }]}>
          {DIGITS}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** A comma belongs to the digit in front of it, and comes and goes with it. */
function Mark({ now, place, size, font, text }: Omit<WheelProps, 'goal'> & { text: string }) {
  const room = useAnimatedStyle(() => {
    const seen = place === 0 ? 1 : Math.min(1, Math.max(0, Math.abs(now.value) / 10 ** place - 0.9) * 10);
    return { width: size * 0.27 * seen, opacity: seen };
  });
  return (
    <Animated.View style={[styles.mark, room]}>
      <Text allowFontScaling={false} style={[styles.still, font, { width: size * 0.27, textAlign: 'center' }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const LEADING = 1.18;
/** A figure in the system typefaces, bold, and a hair closer than they set it. */
const WIDTH = 0.6;

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  still: { includeFontPadding: false },
  digits: { includeFontPadding: false, textAlign: 'center' },
  mark: { overflow: 'hidden' },
});
