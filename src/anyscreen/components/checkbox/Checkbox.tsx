import { useEffect, useRef, useState } from 'react';
import { I18nManager, Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { play, progress, spring, springs, type, useHover, useTheme } from '../../foundation';
import { endToEnd, pen, strokeTime } from './pen';
import { Tile } from './Tile';
import { type Line, Words } from './Words';

export type CheckboxProps = {
  /** `'mixed'` is for a box that stands for several others, when only some of them are checked. */
  checked: boolean | 'mixed';
  /** Called with what it should become. A mixed box asks to be checked. */
  onChange: (checked: boolean) => void;
  /** The words beside it. They are part of what can be tapped, and can take several lines. */
  label: string;
  /** A second, quieter line. */
  detail?: string;
  /** Draws a line through the label when it is checked, for things that are done rather than chosen. */
  strike?: boolean;
  /** Only the box, for a table or a photo. The label is still read out. */
  bare?: boolean;
  disabled?: boolean;
  /** The side of the box. */
  size?: number;
  haptics?: boolean;
  labelStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
};

/** A box with a tile that drops in and is ticked by hand, and flips out again. */
export function Checkbox({
  checked,
  onChange,
  label,
  detail,
  strike = false,
  bare = false,
  disabled = false,
  size = 26,
  haptics = true,
  labelStyle,
  style,
}: CheckboxProps) {
  const theme = useTheme();
  const { over, hover } = useHover();
  const on = checked !== false;
  const through = strike && checked === true;

  const seat = useSharedValue(on ? 1 : 0);
  const flip = useSharedValue(0);
  const edge = useSharedValue(1);
  const press = useSharedValue(0);
  const bend = useSharedValue(checked === 'mixed' ? 0 : 1);
  const drawn = useSharedValue(on ? 1 : 0);
  const struck = useSharedValue(through ? 1 : 0);

  const [lines, setLines] = useState<Line[]>([]);
  const { starts, total } = endToEnd(lines.map((line) => line.width));
  const length = useRef(total);
  useEffect(() => {
    length.current = total;
  });

  const was = useRef(checked);
  useEffect(() => {
    if (was.current === checked) return;
    const fromEmpty = was.current === false;
    was.current = checked;
    const shape = checked === 'mixed' ? 0 : 1;
    if (checked === false) {
      flip.value = withTiming(1, { duration: 230, easing: Easing.bezier(0.3, 0.1, 0.7, 1) }, (out) => {
        if (!out) return;
        seat.value = 0;
        flip.value = 0;
        drawn.value = 0;
      });
    } else if (fromEmpty && flip.value === 0) {
      bend.value = shape;
      seat.value = withSpring(1, DROP);
      drawn.value = withDelay(80, withTiming(1, { duration: shape ? 300 : 170, easing: shape ? pen : Easing.out(Easing.quad) }));
    } else {
      // It is still in the box, or on its way out and caught, so its mark is on it already.
      flip.value = withSpring(0, DROP);
      seat.value = withSpring(1, DROP);
      drawn.value = withTiming(1, { duration: 160 });
      bend.value = withSpring(shape, springs.settle);
    }
  }, [checked, seat, flip, drawn, bend]);

  useEffect(() => {
    if (!through) {
      struck.value = withTiming(0, { duration: 170, easing: Easing.out(Easing.quad) });
      return;
    }
    // Starts as the tick ends, and keeps the speed the pen left it with.
    const wait = struck.value === 0 ? 350 : 0;
    struck.value = withDelay(wait, withTiming(1, { duration: strokeTime(length.current), easing: Easing.bezier(0.3, 0.4, 0.5, 1) }));
  }, [through, struck]);

  const dim = useAnimatedStyle(() => ({ opacity: 1 - 0.5 * progress(struck.value, 0, 1) }));

  const box = <Tile size={size} seat={seat} flip={flip} edge={edge} press={press} bend={bend} drawn={drawn} over={over} />;
  const inside = bare ? Math.max(0, (44 - size) / 2) : 0;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={inside}
      {...(disabled ? null : hover)}
      onPressIn={(e) => {
        edge.value = !bare || e.nativeEvent.locationX > size / 2 ? 1 : -1;
        press.value = withSpring(1, springs.track);
      }}
      onPressOut={() => {
        press.value = withSpring(0, springs.settle);
      }}
      onPress={() => {
        if (haptics) play('tick');
        onChange(checked !== true);
      }}
      style={[bare ? styles.bare : styles.root, disabled && styles.off, style]}
    >
      {box}
      {bare ? null : (
        <View style={styles.words}>
          <View>
            <Animated.View style={dim}>
              <Words style={[type.body, styles.label, { color: theme.ink }, labelStyle]} onLines={setLines}>
                {label}
              </Words>
            </Animated.View>
            {strike
              ? lines.map((line, i) => (
                  <Stroke key={i} line={line} from={starts[i] / total} to={(starts[i] + line.width) / total} struck={struck} />
                ))
              : null}
          </View>
          {detail ? <Text style={[type.small, styles.detail, { color: theme.quiet }]}>{detail}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

/** One line of the words being crossed out, between `from` and `to` of the whole stroke. */
function Stroke({ line, from, to, struck }: { line: Line; from: number; to: number; struck: SharedValue<number> }) {
  const { quiet } = useTheme();
  // Its thickness is a scale as well. As a height it would be rounded to pixels, differently on each row.
  const thin = Math.max(1.5, line.height * 0.062) / BLANK;
  const across = useAnimatedStyle(() => ({ transform: [{ scaleX: progress(struck.value, from, to) }, { scaleY: thin }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.stroke,
        // From the first letter to the last, through the middle of the small ones.
        { left: line.x, width: line.width, top: Math.round(line.y + line.height * 0.55) - BLANK / 2, backgroundColor: quiet },
        across,
      ]}
    />
  );
}

const BLANK = 4;
/** Set down firmly: it lands in a fifth of a second and gives once. */
const DROP = spring(0.26, 0.72);

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44, paddingVertical: 8, userSelect: 'none' },
  bare: { alignSelf: 'flex-start' },
  off: { opacity: 0.38 },
  words: { flex: 1 },
  label: { lineHeight: 23 },
  detail: { marginTop: 1, lineHeight: 20 },
  stroke: { position: 'absolute', height: BLANK, transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
});
