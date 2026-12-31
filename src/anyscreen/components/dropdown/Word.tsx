import type { ReactNode } from 'react';
import { StyleSheet, Text, type TextStyle, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { mix } from '../../foundation';

export type Face = { size: number; weight: TextStyle['fontWeight'] };

/** The type of a value. The page and the list both set it with this, so that one can lie over the other. */
export function Word({ text, face, color, children }: { text: string; face: Face; color: string; children?: ReactNode }) {
  const { size, weight } = face;
  return (
    <View style={[styles.line, { gap: Math.round(4 + size * 0.14) }]}>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={[styles.text, { fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: -size * 0.018, fontWeight: weight, color }]}
      >
        {text}
      </Text>
      {children}
    </View>
  );
}

/** The mark after a word grows with it, but more slowly. */
export const markOf = (size: number) => Math.round(7 + size * 0.36);

const AnimatedPath = Animated.createAnimatedComponent(Path);

type MarkProps = {
  size: number;
  color: string;
  /** 0 is a chevron, 1 a tick. It is the same line: one arm gets shorter and the other longer. */
  ticked?: SharedValue<number>;
  shown?: SharedValue<number>;
};

export function Mark({ size, color, ticked, shown }: MarkProps) {
  const line = useAnimatedProps(() => {
    const t = ticked ? ticked.value : 0;
    const x = mix(12, 9.5, t);
    const y = mix(16, 18, t);
    return { d: `M${mix(4.5, 4, t)} ${mix(8.5, 12.5, t)}L${x} ${y}L${mix(19.5, 20, t)} ${mix(8.5, 6.5, t)}` };
  });
  const seen = useAnimatedStyle(() => ({ opacity: shown ? shown.value : 1 }));
  return (
    <Animated.View style={seen}>
      <Svg width={size} height={size} viewBox="0 0 24 24" pointerEvents="none">
        <AnimatedPath animatedProps={line} fill="none" stroke={color} strokeWidth={size < 18 ? 2.8 : 2.4} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  text: { flexShrink: 1, includeFontPadding: false },
});
