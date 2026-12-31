import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { alpha, useTheme } from '../../foundation';
import { barPath, ringPath, type Run } from './channel';

export type DrawnRun = SharedValue<Run & { bulge: number }>;
type FlatProps = { thickness: number; run: DrawnRun; color: string };

/** A tint of the filling, strong enough to be seen at 4 points. */
export function useTrack(color: string) {
  return alpha(color, useTheme().dark ? 0.3 : 0.16);
}

export function Bar({ width, thickness, run, color }: FlatProps & { width: number }) {
  const track = useTrack(color);
  const filling = useAnimatedProps(() => {
    const { tail, head, bulge } = run.value;
    return { d: barPath(tail * width, (head - tail) * width, 0, thickness, bulge) };
  });
  return (
    <View style={[styles.bar, { height: thickness, borderRadius: thickness / 2, backgroundColor: track }]}>
      <Svg width={width} height={thickness}>
        <Shape animatedProps={filling} fill={color} />
      </Svg>
    </View>
  );
}

export function Ring({ size, thickness, run, color }: FlatProps & { size: number }) {
  const track = useTrack(color);
  const radius = (size - thickness) / 2;
  const filling = useAnimatedProps(() => ({ d: ringPath(size / 2, radius, thickness / 2, run.value, run.value.bulge) }));
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={thickness} />
      <Shape animatedProps={filling} fill={color} />
    </Svg>
  );
}

const Shape = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({ bar: { overflow: 'hidden' } });
