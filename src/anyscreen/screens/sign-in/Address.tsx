import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { mix, Press, progress, useTheme } from '../../foundation';
import { linesOf } from './email';

type AddressProps = {
  address: string;
  /** 0 while it is in the field, 1 when it is the headline. */
  turn: SharedValue<number>;
  /** Where the text stands in the field, from the top of this view. */
  fieldTop: number;
  width: number;
  /** The height it has as a headline. It stands at the bottom of that. */
  height: number;
  /** The headline is there and can be pressed. */
  open: boolean;
  label: string;
  onPress: () => void;
};

/**
 * The address that was typed. It lifts out of the field, breaks at the @ and becomes the headline, because a typing
 * mistake is why most codes never arrive, and this is the moment to see it.
 */
export function Address({ address, turn, fieldTop, width, height, open, label, onPress }: AddressProps) {
  const theme = useTheme();
  /** How wide each line is in the field's type. A line that stays the same while the rest is typed isn't measured again. */
  const [sizes, setSizes] = useState<Record<string, number>>({});

  const lines = linesOf(address);
  const widths = lines.map((line) => sizes[line]);
  const ready = widths.every(Boolean);
  const longest = Math.max(...widths.map((w) => w ?? 1));
  const size = Math.min(LARGEST, (FIELD.fontSize * width) / longest, height / lines.length / LINE);
  // One line under the other, but in the field one behind the other.
  const before = lines.map((_, i) => widths.slice(0, i).reduce((sum, w) => sum + w, 0));

  return (
    <View pointerEvents={open ? 'box-none' : 'none'} style={[StyleSheet.absoluteFill, { width }]}>
      {lines.map((line, i) => (
        <Animated.Text
          key={`${i}${line}`}
          aria-hidden
          allowFontScaling={false}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            setSizes((s) => (s[line] === w ? s : { ...s, [line]: w }));
          }}
          style={[FIELD, styles.ruler]}
        >
          {line}
        </Animated.Text>
      ))}
      {ready
        ? lines.map((line, i) => (
            <Line
              key={i}
              text={line}
              turn={turn}
              size={size}
              color={theme.ink}
              from={{ x: before[i], y: fieldTop }}
              // It may lean over the margin on its way, but not leave the screen.
              room={width + 12}
              long={(widths[i] * size) / FIELD.fontSize}
              to={height - (lines.length - i) * size * LINE}
            />
          ))
        : null}
      {open ? (
        <Press accessibilityLabel={label} onPress={onPress} style={{ height }}>
          {null}
        </Press>
      ) : null}
    </View>
  );
}

type LineProps = { text: string; turn: SharedValue<number>; size: number; color: string; from: { x: number; y: number }; to: number; room: number; long: number };

function Line({ text, turn, size, color, from, to, room, long }: LineProps) {
  const small = FIELD.fontSize / size;
  const place = useAnimatedStyle(() => ({
    opacity: turn.value > 0.004 ? 1 : 0,
    transform: [
      // First up, then across: the second line has to be clear of the first before it goes in under it.
      { translateX: mix(Math.min(from.x * mix(1, 1 / small, turn.value), room - long * mix(small, 1, turn.value)), -size * 0.045, progress(turn.value, 0.3, 1)) },
      { translateY: mix(from.y, to, turn.value) },
      { scale: mix(small, 1, turn.value) },
    ],
  }));
  return (
    <Animated.Text
      aria-hidden
      allowFontScaling={false}
      numberOfLines={1}
      style={[styles.line, { color, width: size * (text.length + 1), fontSize: size, lineHeight: size * LINE, letterSpacing: size * TIGHT }, place]}
    >
      {text}
    </Animated.Text>
  );
}

/** The type in a small `TextField`, which the address has to match to the point or it would jump as it leaves. */
const FIELD = { fontSize: 20, lineHeight: 28, fontWeight: '500', letterSpacing: -0.35, includeFontPadding: false } as const;
const TIGHT = FIELD.letterSpacing / FIELD.fontSize;
const LINE = 1.16;
const LARGEST = 62;

const styles = StyleSheet.create({
  ruler: { position: 'absolute', opacity: 0 },
  line: { position: 'absolute', left: 0, top: 0, fontWeight: '500', includeFontPadding: false, transformOrigin: 'left top' },
});
