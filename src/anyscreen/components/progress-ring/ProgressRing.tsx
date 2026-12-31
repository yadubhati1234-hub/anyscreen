import { type ReactNode, useEffect, useRef } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, heardAs, ltr, play, spring, springs, useTheme, useTones } from '../../foundation';
import { lap } from './lap';

export type ProgressRingProps = {
  /** What is counted: "Steps today". */
  label: string;
  /** What is done, as a share of the goal. 1.25 goes round once and a quarter. */
  value: number;
  /** Read out instead of the percentage: "12,480 of 10,000 steps". */
  spoken?: string;
  size: number;
  thickness?: number;
  /** Cuts the ring into this many parts, for a few things that are done one by one: lessons, glasses, laps. */
  parts?: number;
  /** In the middle. */
  children?: ReactNode;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** The end of the ring is heavy: it takes most of a second, and doesn't swing past. */
const RUN = spring(0.85, 1);

/** A ring that fills up to a goal and goes on when there is more: the second lap lies on the first. */
export function ProgressRing({ label, value, spoken, size, thickness = size * 0.11, parts, children, haptics = true, style }: ProgressRingProps) {
  const theme = useTheme();
  const { back } = useTones();
  const middle = size / 2;
  const radius = middle - thickness / 2;
  /** Between two parts. */
  const gap = Math.min(3, thickness * 0.22);
  const at = useSharedValue(value);
  const swell = useSharedValue(1);
  useEffect(() => {
    at.value = withSpring(Math.max(0, value), RUN);
  }, [value, at]);

  // Once, at the moment when it closes. Not for one that was full from the start.
  const feel = useRef(haptics);
  feel.current = haptics;
  const close = () => feel.current && play('confirm');
  useAnimatedReaction(
    () => at.value >= 0.999,
    (full, was) => {
      if (!full || was !== false) return;
      swell.value = withSequence(withSpring(1.025, springs.track), withSpring(1, springs.settle));
      scheduleOnRN(close);
    },
  );
  const whole = useAnimatedStyle(() => ({ transform: [{ scale: swell.value }] }));

  const first = useAnimatedProps(() => ({ d: lap(middle, radius, 0, at.value), strokeOpacity: at.value > 0.001 ? 1 - clamp((at.value - 1) * 8, 0, 1) : 0 }));
  const under = useAnimatedProps(() => ({ strokeOpacity: at.value > 1 ? 1 : 0 }));
  const second = useAnimatedProps(() => ({ d: lap(middle, radius, 1, Math.max(1, at.value)), strokeOpacity: at.value > 1 ? 1 : 0 }));
  const end = parts ? 'butt' : 'round';
  const band = { fill: 'none', strokeWidth: thickness, strokeLinecap: end } as const;

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      {...heardAs({ min: 0, max: 100, now: Math.round(clamp(value, 0, 1) * 100), text: spoken ?? `${Math.round(value * 100)}%` })}
      style={[{ width: size, height: size }, ltr, styles.root, style, whole]}
    >
      <Svg pointerEvents="none" width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={middle} cy={middle} r={radius} fill="none" stroke={theme.well} strokeWidth={thickness} />
        <AnimatedCircle cx={middle} cy={middle} r={radius} fill="none" stroke={back(theme.slab, 0.8)} strokeWidth={thickness} animatedProps={under} />
        <AnimatedPath {...band} stroke={theme.slab} animatedProps={first} />
        {SHADE.map(([far, dark]) => (
          <Shade key={far} {...band} at={at} middle={middle} radius={radius} far={far * thickness} dark={dark} />
        ))}
        <AnimatedPath {...band} stroke={theme.slab} animatedProps={second} />
        {Array.from({ length: parts ?? 0 }, (_, i) => {
          const [x, y] = [Math.sin((i / parts!) * 2 * Math.PI), -Math.cos((i / parts!) * 2 * Math.PI)];
          const [from, to] = [radius - thickness / 2 - 1, middle + 1];
          return <Line key={i} x1={middle + x * from} y1={middle + y * from} x2={middle + x * to} y2={middle + y * to} stroke={theme.ground} strokeWidth={gap} />;
        })}
      </Svg>
      <View pointerEvents="box-none" style={styles.middle}>{children}</View>
    </Animated.View>
  );
}

/** How far the shadow of the second lap's end reaches, as shares of the thickness, and how dark each piece of it is. */
const SHADE = [[0.42, 0.05], [0.3, 0.06], [0.2, 0.08], [0.11, 0.1], [0.04, 0.12]] as const;

type ShadeProps = { at: SharedValue<number>; middle: number; radius: number; far: number; dark: number; strokeWidth: number; strokeLinecap: 'butt' | 'round'; fill: 'none' };

/** The end lies on the first lap, so it casts a shadow ahead of itself. */
function Shade({ at, middle, radius, far, dark, ...band }: ShadeProps) {
  const props = useAnimatedProps(() => {
    const end = Math.max(1, at.value);
    return { d: lap(middle, radius, Math.max(1, end - 0.02), end + far / (2 * Math.PI * radius)), strokeOpacity: dark * clamp((at.value - 1) * 20, 0, 1) };
  });
  return <AnimatedPath {...band} stroke="#000" animatedProps={props} />;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
