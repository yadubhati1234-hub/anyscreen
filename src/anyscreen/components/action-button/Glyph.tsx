import { useLayoutEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { spring, useTheme } from '../../foundation';
import { type GlyphName, glyphs, linesOf, pairUp, pathAt } from './glyphs';

/** The drawing it comes from, the one it goes to, how far it is, and how full of colour. */
export type Drawing = { from: SharedValue<number[]>; to: SharedValue<number[]>; t: SharedValue<number>; full: SharedValue<number> };

/** Lines arrive like the hand of a clock, a touch past and back. */
const TURN = spring(0.38, 0.78);

const flat = (name: GlyphName) => glyphs[name].lines.flatMap((l) => [...l]);

/** Turns into the drawing called `name` whenever that changes, from whatever it looks like at that moment. */
export function useDrawing(name: GlyphName): Drawing {
  const still = useReducedMotion();
  const from = useSharedValue<number[]>(flat(name));
  const to = useSharedValue<number[]>(flat(name));
  const t = useSharedValue(1);
  const full = useSharedValue(glyphs[name].solid ? 1 : 0);
  const shown = useRef(name);
  useLayoutEffect(() => {
    if (shown.current === name) return;
    shown.current = name;
    const [a, b, k] = [from.get(), to.get(), t.get()];
    const now = b.map((v, i) => a[i] + (v - a[i]) * k);
    const next = pairUp(linesOf(now), glyphs[name].lines);
    from.set(next.from);
    to.set(next.to);
    t.set(still ? 1 : 0);
    t.set(withSpring(1, TURN));
    full.set(withSpring(glyphs[name].solid ? 1 : 0, TURN));
  }, [name, still, from, to, t, full]);
  return { from, to, t, full };
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** One drawing in one colour. Two of them can share a `drawing`, for example above and below a rising colour. */
export function Drawn({ drawing, size, color, weight = 2 }: { drawing: Drawing; size: number; color: string; weight?: number }) {
  const { from, to, t, full } = drawing;
  const path = useAnimatedProps(() => ({ d: pathAt(from.value, to.value, t.value), fillOpacity: Math.min(1, Math.max(0, full.value)) }));
  return (
    <View pointerEvents="none" style={styles.glyph}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <AnimatedPath animatedProps={path} fill={color} stroke={color} strokeWidth={weight} strokeLinejoin="miter" strokeMiterlimit={3} />
      </Svg>
    </View>
  );
}

export type GlyphProps = {
  name: GlyphName;
  size?: number;
  color?: string;
  /** Line width on the 24 point grid. */
  weight?: number;
};

/** An icon whose lines move over into the next one when `name` changes. Decorative: put its meaning in the label around it. */
export function Glyph({ name, size = 24, color, weight }: GlyphProps) {
  const theme = useTheme();
  return <Drawn drawing={useDrawing(name)} size={size} color={color ?? theme.ink} weight={weight} />;
}

const styles = StyleSheet.create({ glyph: { flexShrink: 0 } });
