import { useEffect } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { heardAs, ltr, spring, useTheme, useTones } from '../../foundation';
import { blocks } from './blocks';

export type UsageMeterProps = {
  /** What is used up: "Mobile data". */
  label: string;
  used: number;
  /** How much there is. When it grows, the blocks make room for the new ones. */
  total: number;
  /** What will be used by the end if it goes on like this. Shown in a pale tone, as far as there is room. */
  expected?: number;
  /** What one block stands for. Choose it so that there are 8 to 30 of them. */
  unit?: number;
  /** Read out: "5.2 of 10 gigabytes used". */
  spoken: string;
  width: number;
  height?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
};

/** Blocks slide on a table: quick to start, and no bounce when they touch. */
const SLIDE = spring(0.6, 1);

/** What is used of what there is, in blocks that can be counted, and how far it will go at this pace. */
export function UsageMeter({ label, used, total, expected = 0, unit = 1, spoken, width, height = 72, gap = 4, style }: UsageMeterProps) {
  const theme = useTheme();
  const { back } = useTones();
  const room = useGlide(total / unit);
  const full = useGlide(used / unit);
  const ahead = useGlide(Math.max(used, expected) / unit);
  const size = [width, height, gap, Math.min(7, width / (total / unit) / 3)] as const;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      {...heardAs({ min: 0, max: total, now: Math.min(total, used), text: spoken })}
      style={[{ width, height }, ltr, styles.root, style]}
    >
      <Svg pointerEvents="none" width={width} height={height}>
        <Blocks to={room} room={room} size={size} fill={theme.well} />
        <Blocks to={ahead} room={room} size={size} fill={back(theme.slab, theme.dark ? 0.42 : 0.34)} />
        <Blocks to={full} room={room} size={size} fill={theme.slab} />
      </Svg>
    </View>
  );
}

function useGlide(to: number) {
  const at = useSharedValue(to);
  useEffect(() => {
    at.value = withSpring(to, SLIDE);
  }, [to, at]);
  return at;
}

type BlocksProps = { to: SharedValue<number>; room: SharedValue<number>; size: readonly [number, number, number, number]; fill: string };

function Blocks({ to, room, size: [width, height, gap, corner], fill }: BlocksProps) {
  const drawn = useAnimatedProps(() => ({ d: blocks(0, to.value, room.value, width, height, gap, corner) || 'M0 0' }));
  return <AnimatedPath fill={fill} animatedProps={drawn} />;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({ root: { overflow: 'hidden', flexShrink: 0 } });
