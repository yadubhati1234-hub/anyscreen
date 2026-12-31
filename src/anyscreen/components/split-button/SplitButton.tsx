import { useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha, clamp, Icon, type IconName, mix, play, Press, spring, useHover, useTheme } from '../../foundation';

export type SplitHalf = {
  label: string;
  icon?: IconName;
  onPress: () => void;
  /** Goes white as the two come apart, so that the other one is the one to press. */
  quiet?: boolean;
};

export type SplitButtonProps = {
  /** While it is whole: "Pause". */
  whole: SplitHalf;
  /** What it falls apart into: "Finish" and "Resume". */
  halves: readonly [SplitHalf, SplitHalf];
  split: boolean;
  height?: number;
  gap?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const APART = spring(0.42, 0.78);
/** For so many milliseconds after the cut neither half can be pressed, so that a double tap decides nothing. */
const CALM = 420;

/** One button that comes apart into two, and closes again. For a thing that is stopped first and decided about after. */
export function SplitButton({ whole, halves, split, height = 72, gap = 8, haptics = true, style }: SplitButtonProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const apart = useSharedValue(split ? 1 : 0);
  const cut = useRef(0);
  /** A mouse over the whole one. */
  const { over, hover } = useHover();
  useEffect(() => {
    if (split) cut.current = Date.now();
    over.value = 0;
    apart.value = withSpring(split ? 1 : 0, APART);
  }, [split, apart, over]);

  const press = (half: SplitHalf, feel: 'grab' | 'land') => () => {
    if (half !== whole && Date.now() - cut.current < CALM) return;
    if (haptics) play(feel);
    half.onPress();
  };
  const word = useAnimatedStyle(() => ({ opacity: 1 - clamp(apart.value * 2.4, 0, 1), transform: [{ scale: mix(1, 0.94, clamp(apart.value, 0, 1)) }] }));
  const shared = { apart, over, width, height, gap };
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ height }, style]}>
      {width ? (
        <>
          <Half {...shared} side={0} half={halves[0]} split={split} onPress={press(halves[0], 'land')} />
          <Half {...shared} side={1} half={halves[1]} split={split} onPress={press(halves[1], 'grab')} />
          {split ? null : (
            <Press {...hover} accessibilityLabel={whole.label} onPress={press(whole, 'grab')} style={StyleSheet.absoluteFill}>
              <View />
            </Press>
          )}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.words, word]}>
            {whole.icon ? <Icon name={whole.icon} size={22} color={theme.onSlab} /> : null}
            <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.word, { color: theme.onSlab }]}>{whole.label}</Animated.Text>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

type HalfProps = {
  side: 0 | 1;
  half: SplitHalf;
  split: boolean;
  apart: SharedValue<number>;
  over: SharedValue<number>;
  width: number;
  height: number;
  gap: number;
  onPress: () => void;
};

/** One side. Its cut edge is straight while the button is whole, and rounds off as the gap opens. */
function Half({ side, half, split, apart, over, width, height, gap, onPress }: HalfProps) {
  const theme = useTheme();
  const color = half.quiet ? theme.ink : theme.onSlab;
  const from = theme.slab;
  const face = half.quiet ? theme.raised : from;
  const { over: mine, hover } = useHover();
  const near = useAnimatedStyle(() => ({ opacity: Math.max(over.value, mine.value) }));
  const wide = (width - gap) / 2;
  const box = useAnimatedStyle(() => {
    const open = Math.max(0, apart.value);
    const cut = (height / 2) * clamp(open, 0, 1);
    const round = height / 2;
    return {
      backgroundColor: interpolateColor(open, [0.1, 0.7], [from, face]),
      // Half a point over the middle while it is whole, so that no line shows.
      width: mix(width / 2 + 0.5, wide, open),
      borderTopLeftRadius: side ? cut : round,
      borderBottomLeftRadius: side ? cut : round,
      borderTopRightRadius: side ? round : cut,
      borderBottomRightRadius: side ? round : cut,
    };
  }, [width, height, wide, side, from, face]);
  const word = useAnimatedStyle(() => ({ opacity: clamp(apart.value * 2.4 - 1.2, 0, 1), transform: [{ translateX: (side ? -1 : 1) * 16 * (1 - clamp(apart.value, 0, 1.2)) }] }));
  return (
    <Animated.View style={[styles.half, side ? styles.right : styles.left, box]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(color, half.quiet ? 0.06 : 0.12) }, near]} />
      <Press {...hover} disabled={!split} accessibilityLabel={half.label} accessibilityElementsHidden={!split} importantForAccessibility={split ? 'auto' : 'no-hide-descendants'} onPress={onPress} style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.words, word]}>
          {half.icon ? <Icon name={half.icon} size={20} color={color} /> : null}
          <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.word, { color }]}>{half.label}</Animated.Text>
        </Animated.View>
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  half: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  left: { left: 0 },
  right: { right: 0 },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  word: { fontSize: 19, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3 },
});
