import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { alpha, mix, progress, Slab, useTheme } from '../../foundation';
import { markAt } from './pen';

type TileProps = {
  /** The box it sits in. */
  size: number;
  /** 0 above the box, 1 down in it. */
  seat: SharedValue<number>;
  /** 0 flat, 1 out. It turns around the edge that was pressed. */
  flip: SharedValue<number>;
  /** That edge: 1 for the right one, -1 for the left. */
  edge: SharedValue<number>;
  press: SharedValue<number>;
  /** 0 is the bar, 1 the tick. */
  bend: SharedValue<number>;
  drawn: SharedValue<number>;
  /** A mouse is on it. */
  over: SharedValue<number>;
};

/** The box, and the tile that is put in it and flipped out of it. */
export function Tile({ size, seat, flip, edge, press, bend, drawn, over }: TileProps) {
  const theme = useTheme();
  const corner = size * 0.3;
  const tile = size;

  const lying = useAnimatedStyle(() => {
    const up = 1 - seat.value;
    // A finger on it already tips it a little, on the side it will turn around.
    const tip = press.value * seat.value * (1 - flip.value) * 13;
    const side = edge.value * (tile / 2);
    return {
      opacity: Math.min(progress(seat.value, 0, 0.35), 1 - progress(flip.value, 0.82, 1)),
      transform: [
        { perspective: size * 5 },
        { translateY: -up * size * 0.55 - Math.sin(Math.min(1, flip.value) * Math.PI * 0.5) * size * 0.5 },
        { scale: mix(1, 1.45, up) },
        { translateX: side },
        { rotateY: `${edge.value * (tip + flip.value * 104)}deg` },
        { translateX: -side },
      ],
    };
  });
  const near = useAnimatedStyle(() => ({ opacity: Math.max(over.value, press.value) }));
  const mark = useAnimatedProps(() => ({ d: markAt(bend.value, drawn.value) }));

  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: corner, backgroundColor: theme.dark ? alpha(theme.ink, 0.04) : theme.raised, boxShadow: `inset 0px 0px 0px ${LINE}px ${alpha(theme.ink, theme.dark ? 0.42 : 0.44)}` }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: corner, backgroundColor: theme.wash, boxShadow: `inset 0px 0px 0px ${LINE + 0.25}px ${theme.tint}` }, near]} />
      <Animated.View style={[styles.tile, { width: tile, height: tile, borderRadius: corner }, lying]}>
        <View style={[styles.clip, { borderRadius: corner }]}>
          <Slab radius={corner} />
          <Svg width={tile} height={tile} viewBox="0 0 24 24" style={StyleSheet.absoluteFill}>
            <AnimatedPath animatedProps={mark} fill="none" stroke={theme.onSlab} strokeWidth={WEIGHT} strokeLinejoin="miter" />
          </Svg>
        </View>
      </Animated.View>
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Strong enough to be found by somebody who sees little contrast. */
const LINE = 1.5;
const WEIGHT = 2.6;

const styles = StyleSheet.create({
  tile: { position: 'absolute', left: 0, top: 0 },
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
