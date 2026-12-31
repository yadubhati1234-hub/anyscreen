import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, type TextStyle, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { mix, progress } from '../../foundation';
import { turnOf } from './fold';

export const DOT = '\u2022';

type VeilProps = {
  text: string;
  hidden: boolean;
  style: TextStyle;
  color: string;
  /** Every letter has been measured. From here on it stands in for what the field draws. */
  onReady: () => void;
  onDone: () => void;
};

/**
 * Letters turning into dots, or back, one after another. A phone swaps them all at once, so while it does, these are
 * drawn over the field. They start and end exactly where the field has them, and then leave it to the field.
 */
export function Veil({ text, hidden, style, color, onReady, onDone }: VeilProps) {
  const letters = [...text];
  const count = letters.length;
  const measured = useRef<number[]>([]);
  /** The width of every letter, and of a dot at the end. */
  const [widths, setWidths] = useState<number[] | null>(null);
  const t = useSharedValue(hidden ? 0 : 1);

  const measure = (i: number, width: number) => {
    measured.current[i] = width;
    if (widths || measured.current.filter((w) => w !== undefined).length <= count) return;
    setWidths([...measured.current]);
    onReady();
  };
  useEffect(() => {
    if (!widths) return;
    // The pace of a word being read, not of a thing being moved, so it is timed and even.
    t.value = withTiming(hidden ? 1 : 0, { duration: 200 + Math.min(count, 14) * 22, easing: Easing.linear }, (done) => {
      if (done) scheduleOnRN(onDone);
    });
  }, [widths, hidden]);

  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
      {widths
        ? letters.map((letter, i) => <Turning key={i} letter={letter} at={i} widths={widths} t={t} style={style} color={color} />)
        : [...letters, DOT].map((letter, i) => (
            <Text key={i} maxFontSizeMultiplier={1.4} onLayout={(e) => measure(i, e.nativeEvent.layout.width)} style={[style, styles.unseen]}>
              {letter === ' ' ? '\u00a0' : letter}
            </Text>
          ))}
    </View>
  );
}

type TurningProps = { letter: string; at: number; widths: number[]; t: SharedValue<number>; style: TextStyle; color: string };

function Turning({ letter, at, widths, t, style, color }: TurningProps) {
  const count = widths.length - 1;
  const dot = widths[count];
  const place = useAnimatedStyle(() => {
    let x = 0;
    for (let i = 0; i < at; i++) x += mix(widths[i], dot, turnOf(t.value, i, count));
    return { transform: [{ translateX: x }] };
  });
  // The letter draws together into the place of its dot.
  const drawn = useAnimatedStyle(() => {
    const turned = turnOf(t.value, at, count);
    return {
      opacity: 1 - progress(turned, 0.35, 0.7),
      transform: [{ translateX: ((dot - widths[at]) / 2) * turned }, { scale: mix(1, 0.15, turned) }],
    };
  });
  const dotted = useAnimatedStyle(() => {
    const turned = turnOf(t.value, at, count);
    return { opacity: progress(turned, 0.35, 0.6), transform: [{ scale: mix(1.5, 1, turned) }] };
  });
  return (
    <Animated.View style={[styles.cell, place]}>
      <Animated.Text maxFontSizeMultiplier={1.4} style={[style, styles.glyph, { color }, drawn]}>
        {letter}
      </Animated.Text>
      <Animated.Text maxFontSizeMultiplier={1.4} style={[style, styles.glyph, { color }, dotted]}>
        {DOT}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  unseen: { opacity: 0 },
  cell: { position: 'absolute', left: 0, top: 0 },
  glyph: { position: 'absolute', left: 0, top: 0 },
});
