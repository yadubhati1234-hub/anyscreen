import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { clamp, mix, Roll, useTheme } from '../../foundation';
import { ballOf, breakAt, burstPath, homeOf, neckPath, pillPath, tailPath } from './liquid';
import type { Tug } from './useTug';

type BlobProps = {
  tug: Tug;
  /** The canvas, and where home is in it. */
  canvas: { width: number; height: number };
  at: { x: number; y: number };
  /** 0 to 1 as it grows out of the corner, and the way it comes from. */
  grown: SharedValue<number>;
  root: { x: number; y: number };
  width: SharedValue<number>;
  height: SharedValue<number>;
  face: { text: string; value: number } | null;
  tone: 'solid' | 'quiet';
  /** The colour behind, for the ring that is cut out of what the badge sits on. */
  cut?: string;
};

/** Draws the badge in any state: at rest, on its neck, torn off, bursting. */
export function Blob({ tug, canvas, at, grown, root, width, height, face, tone, cut }: BlobProps) {
  const theme = useTheme();
  const { x, y, held, loose, broken, tear, burst, drift } = tug;

  const shape = useDerivedValue(() => {
    const size = Math.max(0, grown.value);
    const ball = ballOf(width.value, height.value);
    const apart = Math.hypot(x.value, y.value);
    const base = { x: at.x + root.x * (1 - size), y: at.y + root.y * (1 - size) };
    // What is left at home is drawn in once the neck is broken, and swells again when the ball takes hold.
    const left = homeOf(ball, loose.value ? breakAt(ball) : apart) * clamp(1 - broken.value, 0, 1);
    return {
      base,
      ball: { x: base.x + x.value, y: base.y + y.value },
      wide: mix(width.value, ball * 2, held.value) * size,
      tall: mix(height.value, ball * 2, held.value) * size,
      left: apart < 0.5 && !loose.value ? 0 : left * size,
      apart,
    };
  });

  const body = useAnimatedProps(() => {
    const { base, ball, wide, tall, left } = shape.value;
    if (burst.value > 0) return { d: burstPath(ball, ballOf(width.value, height.value), burst.value, drift.value) };
    let d = pillPath(ball, wide, tall);
    if (left > 0.1) d += pillPath(base, left * 2, left * 2);
    if (!loose.value) return { d: left > 0.1 ? d + neckPath(base, left, ball, tall / 2) : d };
    // The two points begin where the thread was and run back into their balls.
    const long = Math.hypot(tear.value.x, tear.value.y);
    const point = long * 0.42;
    const gone = clamp(broken.value, 0, 1);
    d += tailPath(ball, base, tall / 2, mix(long - point, tall / 2, gone));
    return { d: left > 0.1 ? d + tailPath(base, ball, left, mix(point, left, gone)) : d };
  });

  const ring = useAnimatedProps(() => {
    const { base, wide, tall, left, apart } = shape.value;
    // It opens round the badge, and closes as the badge leaves.
    const away = burst.value > 0 || loose.value ? 1 : clamp(apart / 14, 0, 1);
    const w = mix(wide, left * 2, away);
    const h = mix(tall, left * 2, away);
    const gap = GAP * 2 * clamp(h / 8, 0, 1);
    return { d: h > 0.2 ? pillPath(base, w + gap, h + gap) : '' };
  });

  const said = useAnimatedStyle(() => {
    const { ball } = shape.value;
    return {
      opacity: burst.value > 0 ? 0 : clamp(grown.value * 2 - 1, 0, 1),
      transform: [{ translateX: ball.x - at.x }, { translateY: ball.y - at.y }, { scale: clamp(grown.value, 0.01, 1.2) }],
    };
  });

  const solid = tone === 'solid';
  return (
    <View pointerEvents="none" style={canvas}>
      <Svg width={canvas.width} height={canvas.height}>
        {cut ? <Line animatedProps={ring} fill={cut} /> : null}
        <Line animatedProps={body} fill={solid ? theme.slab : theme.press} />
      </Svg>
      {face ? (
        <Animated.View style={[styles.face, { left: at.x, top: at.y - 7 }, said]}>
          <Roll text={face.text} value={face.value} size={12} weight="700" align="center" color={solid ? theme.onSlab : theme.ink} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const Line = Animated.createAnimatedComponent(Path);

/** How much is cut out round it. */
const GAP = 2.5;

const styles = StyleSheet.create({
  face: { position: 'absolute', width: 0, height: 14, alignItems: 'center', justifyContent: 'center' },
});
