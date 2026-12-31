import { type ReactNode, useEffect } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { clamp, heardAs, ltr, spring, tabular, useSteps, useTheme } from '../../foundation';
import { placeOf, ticksAt } from './scale';

export type GaugeProps = {
  /** What it measures: "Download". */
  label: string;
  value: number;
  /** Numbers on the scale, at equal distances whatever they are: `[0, 5, 10, 50, 100, 500, 1000]`. */
  marks: readonly number[];
  format?: (value: number) => string;
  size?: number;
  /** Degrees that the scale takes up. It is open at the bottom. */
  sweep?: number;
  /** How many ticks. */
  count?: number;
  /** In the middle: the value, its unit. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A needle with a little weight. */
const NEEDLE = spring(0.55, 0.8);

/** A round scale of fine ticks. They rise where the value is, and lean ahead when it moves fast. */
export function Gauge({ label, value, marks, format = String, size = 342, sweep = 264, count = 89, children, style }: GaugeProps) {
  const theme = useTheme();
  const steps = useSteps(5);
  const wide = (sweep * Math.PI) / 180;
  const place = useSharedValue(placeOf(value, marks));
  useEffect(() => {
    place.value = withSpring(placeOf(value, marks), NEEDLE);
  }, [value, marks, place]);

  // The wave of long ticks runs ahead of a value that moves, and comes back to it when it stops.
  const lean = useSharedValue(0);
  useAnimatedReaction(
    () => place.value,
    (now, was) => {
      if (was === null || now === was) return;
      lean.value = withSpring(clamp((now - was) * 2.4, -0.08, 0.08), LEAN);
    },
  );
  const shape = { count, sweep: wide, centre: size / 2, radius: size / 2 - 2, short: size * 0.05, long: size * 0.15 };
  const ticks = useDerivedValue(() => ticksAt(clamp(place.value, 0, 1), lean.value, shape));
  const passed = useAnimatedProps(() => ({ d: ticks.value.passed }));
  const ahead = useAnimatedProps(() => ({ d: ticks.value.ahead }));
  const stroke = Math.max(2, ((size * Math.PI * (sweep / 360)) / count) * 0.36);
  const reach = size / 2 - shape.long - 18;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      {...heardAs({ text: format(value) })}
      style={[{ width: size, height: size }, ltr, styles.root, style]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <AnimatedPath stroke={steps[3].fill} strokeWidth={stroke} strokeLinecap="round" animatedProps={ahead} />
        <AnimatedPath stroke={steps[0].fill} strokeWidth={stroke} strokeLinecap="round" animatedProps={passed} />
      </Svg>
      {marks.map((mark, i) => {
        const a = (i / (marks.length - 1) - 0.5) * wide;
        return (
          <Text
            key={mark}
            allowFontScaling={false}
            style={[styles.mark, tabular, { color: theme.quiet, left: size / 2 + Math.sin(a) * reach - 30, top: size / 2 - Math.cos(a) * reach - 10 }]}
          >
            {mark}
          </Text>
        );
      })}
      {children}
    </View>
  );
}

const LEAN = spring(0.5, 0.7);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, userSelect: 'none' },
  mark: { position: 'absolute', width: 60, textAlign: 'center', fontSize: 13, lineHeight: 20 },
});
