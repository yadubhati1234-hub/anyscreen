import { memo, useEffect, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ltr } from './ltr';
import { mod } from './math';
import { springs } from './motion';

/** 0 to 9 three times over, so a wheel can run past 9 or 0 in either direction without a gap. */
const WHEEL = Array.from({ length: 30 }, (_, i) => i % 10).join('\n');

export type RollingNumberProps = {
  /** The number as it should read, already formatted: "1,284.50". */
  text: string;
  size: number;
  color: string;
  weight?: TextStyle['fontWeight'];
  /** Set this while a finger is changing the number. The digits then switch at once, because rolling ones would lag behind the hand. */
  live?: boolean;
  /** Width of a digit, as a share of `size`. */
  digit?: number;
  style?: StyleProp<ViewStyle>;
};

const asNumber = (text: string) => Number(text.replace(/[^\d.-]/g, '')) || 0;

/**
 * Digits that roll to their new value like a counter, up when the number grows and down when it
 * shrinks. Screen readers skip it, so say the value in the parent's label.
 */
export const RollingNumber = memo(function RollingNumber({
  text,
  size,
  color,
  weight = '500',
  live = false,
  digit = 0.61,
  style,
}: RollingNumberProps) {
  const before = useRef(text);
  const up = asNumber(text) >= asNumber(before.current);
  useEffect(() => {
    before.current = text;
  });

  const cells = [...text];
  const look: TextStyle = { fontSize: size, lineHeight: size * 1.2, color, fontWeight: weight, fontVariant: ['tabular-nums'] };
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.row, { height: size * 1.2 }, style]}
    >
      {cells.map((c, i) => {
        // Counted from the right, so the units keep their wheel when the number gets longer.
        const key = cells.length - i;
        return /\d/.test(c) ? (
          <Wheel key={`d${key}`} digit={Number(c)} up={up} live={live} height={size * 1.2} width={size * digit} look={look} />
        ) : (
          <Text key={`c${key}`} allowFontScaling={false} style={[styles.glyph, look]}>
            {c}
          </Text>
        );
      })}
    </View>
  );
});

type WheelProps = { digit: number; up: boolean; live: boolean; height: number; width: number; look: TextStyle };

const Wheel = memo(function Wheel({ digit, up, live, height, width, look }: WheelProps) {
  const target = useRef(digit);
  const turn = useSharedValue(digit);
  useEffect(() => {
    const now = mod(target.current, 10);
    if (now === digit) return;
    target.current += up ? mod(digit - now, 10) : -mod(now - digit, 10);
    turn.value = live ? target.current : withSpring(target.current, springs.snap);
  }, [digit, up, live, turn]);
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: -(mod(turn.value, 10) + 10) * height }] }));

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Animated.View style={[styles.wheel, roll]}>
        <Text allowFontScaling={false} style={[styles.glyph, look]}>
          {WHEEL}
        </Text>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', ...ltr },
  wheel: { position: 'absolute', left: -20, right: -20, top: 0 },
  glyph: { textAlign: 'center', includeFontPadding: false },
});
