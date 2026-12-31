import { type ReactNode, useMemo, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { clamp, gradient, ltr, readableOn, spring, useTheme } from '../../foundation';
import { Drop, useDrop } from './Drop';
import { blend } from './hanging';
import { bodyPath, distant, DOWN, heightAt, leanAt, liftOf, linePath, type Surface, swellOf, UP } from './swell';

/** What a `Sea` and the `PullDrop` under it have to know of each other. */
export type SeaLink = {
  gap: SharedValue<number>;
  drop: ReturnType<typeof useDrop>;
  /** Where the finger is, across the screen. Below 0 until there has been one. */
  finger: SharedValue<number>;
  /** Seconds since the drop fell back in. */
  ring: SharedValue<number>;
};

/** Make one, and give it to both the `Sea` and the `PullDrop`. */
export function useSea(): SeaLink {
  const gap = useSharedValue(0);
  const drop = useDrop(gap);
  const finger = useSharedValue(-1);
  const ring = useSharedValue(99);
  return useMemo(() => ({ gap, drop, finger, ring }), [gap, drop, finger, ring]);
}

export type SeaProps = {
  link: SeaLink;
  /** The water, as a hex value. See `useWater`. */
  color?: string;
  /** Height of the waves in metres, and the seconds from one to the next. */
  waves?: number;
  period?: number;
  /** From the top of this view down to still water. */
  surface: number;
  /** Something that rides on the water and leans with it. Its bottom edge hangs `draught` points under the surface. */
  float?: ReactNode;
  /** Where it floats, from 0 (left) to 1, and how wide and deep it is. */
  floatAt?: number;
  floatWidth?: number;
  draught?: number;
  /** Give it a height here. */
  style?: StyleProp<ViewStyle>;
  /** Drawn over the water. */
  children?: ReactNode;
};

/** The colour of the water. It is the sea's own in every theme, and darker at night. */
export function useWater(color?: string) {
  const theme = useTheme();
  const water = color ?? (theme.dark ? '#17506e' : '#1f6488');
  /** `on` is for words in the water. */
  return { water, on: readableOn(water) };
}

/** The sea in cross-section. Pulling the list under it raises the swell, and the drop comes out of it and falls back in. */
export function Sea({
  link,
  color,
  waves = 1,
  period = 8,
  surface,
  float,
  floatAt = 0.2,
  floatWidth = 44,
  draught = 14,
  style,
  children,
}: SeaProps) {
  const theme = useTheme();
  const { water, on } = useWater(color);
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const { gap, drop, finger, ring } = link;
  const { phase } = drop;

  const { tall, long } = swellOf(waves, period);
  const height = useDerivedValue(() => withSpring(tall, WEATHER), [tall]);
  const length = useDerivedValue(() => withSpring(long, WEATHER), [long]);
  const travel = useSharedValue(1.1);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (still) return;
    // Half the real time, or the waves would hardly seem to move at this size.
    travel.value += (Math.min(timeSincePreviousFrame ?? 0, 50) / 1000) * ((4 * Math.PI) / period);
  });

  const lift = useSharedValue(0);
  useAnimatedReaction(
    () => ({ now: phase.value, pulled: gap.value }),
    ({ now, pulled }, before) => {
      if (now === 'attached' || now === 'loose') lift.value = liftOf(pulled);
      else if (now === 'waiting' && before?.now !== 'waiting') lift.value = withSpring(0, SLUMP);
    },
  );

  const sea = useDerivedValue<Surface>(() => {
    // The drop keeps clear of the sides and of what floats.
    const middle = floatAt * width;
    const [from, to] = float && floatAt < 0.5 ? [middle + floatWidth / 2 + 64, width - 48] : [48, float ? middle - floatWidth / 2 - 64 : width - 48];
    return {
      travel: travel.value,
      tall: height.value,
      long: length.value,
      lift: lift.value,
      at: clamp(finger.value < 0 ? width * 0.62 : finger.value, from, Math.max(from, to)),
      ring: ring.value,
    };
  });

  const far = useAnimatedProps(() => ({ d: distant(width, 27, 0.5, 0.62, 2.1, sea.value) }));
  const middle = useAnimatedProps(() => ({ d: distant(width, 13, 0.74, 0.8, 4.4, sea.value) }));
  const near = useAnimatedProps(() => ({ d: bodyPath(width, UP, UP + DOWN, sea.value) }));
  const first = useAnimatedProps(() => ({ d: linePath(width, UP, 9, sea.value) }));
  const second = useAnimatedProps(() => ({ d: linePath(width, UP, 21, sea.value) }));
  const third = useAnimatedProps(() => ({ d: linePath(width, UP, 38, sea.value) }));

  const riding = useAnimatedStyle(() => {
    const x = floatAt * width;
    return { transform: [{ translateY: -heightAt(x, sea.value) }, { rotate: `${leanAt(x, floatWidth, sea.value) * 0.85}deg` }] };
  });
  const standing = useAnimatedStyle(() => {
    const { at } = sea.value;
    return { transform: [{ translateX: at }, { translateY: -heightAt(at, sea.value) }, { rotate: `${leanAt(at, 20, sea.value)}deg` }] };
  });

  const back = theme.ground;
  const line = blend(water, on, 0.3);
  const depth = blend(water, readableOn(water) === '#ffffff' ? '#04141f' : '#5b7480', 0.35);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[ltr, style]}>
      {width ? (
        <View aria-hidden style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={width} height={UP + DOWN} style={[styles.strip, { top: surface - UP }]}>
            <Swell animatedProps={far} fill={blend(water, back, 0.66)} />
            <Swell animatedProps={middle} fill={blend(water, back, 0.36)} />
          </Svg>
          <Animated.View
            style={[styles.float, { left: floatAt * width - floatWidth / 2, width: floatWidth, height: surface + draught, transformOrigin: [floatWidth / 2, surface, 0] }, riding]}
          >
            {float}
          </Animated.View>
          <Animated.View style={[styles.drop, { top: surface + 1.5 }, standing]}>
            <Drop drop={drop} gap={gap} tone={water} rises />
          </Animated.View>
          <Svg width={width} height={UP + DOWN} style={[styles.strip, { top: surface - UP }]}>
            <Swell animatedProps={near} fill={water} />
            <Swell animatedProps={first} fill="none" stroke={line} strokeWidth={1.4} opacity={0.9} />
            <Swell animatedProps={second} fill="none" stroke={line} strokeWidth={1.1} opacity={0.6} />
            <Swell animatedProps={third} fill="none" stroke={line} strokeWidth={0.9} opacity={0.35} />
          </Svg>
          <View style={[styles.deep, { top: surface + DOWN - 1 }, gradient(`linear-gradient(180deg, ${water} 0px, ${depth} 240px, ${depth} 100%)`)]} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

const Swell = Animated.createAnimatedComponent(Path);

/** The sea takes a while to get up. */
const WEATHER = spring(1.8, 1);
/** The raised water falls back and swings through once. */
const SLUMP = spring(0.8, 0.4);

const styles = StyleSheet.create({
  strip: { position: 'absolute', left: 0 },
  float: { position: 'absolute', top: 0, justifyContent: 'flex-end', alignItems: 'center' },
  drop: { position: 'absolute', left: 0, width: 0, height: 0 },
  // Far enough down for the longest pull, where the list has gone from in front of it.
  deep: { position: 'absolute', left: 0, right: 0, bottom: -320 },
});
