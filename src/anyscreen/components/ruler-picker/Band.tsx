import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { clamp, toValue } from '../../foundation';
import { majorsNear, type Scale } from './scale';

type BandProps = Scale & {
  /** A colour, or a view of your own. */
  background: ReactNode;
  marks: string;
  needle: string;
  /** Marks fade towards the sides, where a round thing turns away. */
  round?: boolean;
  children?: ReactNode;
};

/** Ticks and their numbers on a surface that stays still, under a needle in the middle. */
export function Band({ background, marks, needle, round = false, children, ...scale }: BandProps) {
  const { width, spacing, height } = scale;
  const slots = width ? Math.ceil(width / spacing) + 2 : 0;
  const plain = typeof background === 'string';
  return (
    <View style={[styles.band, { height }, plain && { backgroundColor: background }]}>
      {plain ? null : background}
      {Array.from({ length: slots }, (_, slot) => (
        <Tick key={slot} slot={slot} slots={slots} color={marks} round={round} {...scale} index={0} />
      ))}
      <Labels {...scale} color={marks} />
      <View style={[styles.needle, { top: height / 6, bottom: height / 7, left: width / 2 - 2.5, backgroundColor: needle }]} />
      {children}
    </View>
  );
}

type TickProps = Scale & { slot: number; slots: number; color: string; round: boolean };

/**
 * There are only as many ticks as fit on screen. Each one wraps round to the other side when it
 * leaves, so a ruler with 10,000 steps costs the same as one with 50.
 */
const Tick = memo(function Tick({ slot, slots, position, count, width, spacing, height, majorEvery, color, round }: TickProps) {
  const animated = useAnimatedStyle(() => {
    const i = slot + slots * Math.round((position.value - slot) / slots);
    const away = (i - position.value) * spacing;
    const near = Math.exp(-(away * away) / 5200);
    const major = i % majorEvery === 0;
    const half = !major && majorEvery % 2 === 0 && i % (majorEvery / 2) === 0;
    const edge = round ? 1 - Math.pow(Math.min(1, Math.abs(away) / (width / 2 + 40)), 3) * 0.7 : clamp((width / 2 - Math.abs(away)) / FADE, 0, 1);
    return {
      opacity: i < 0 || i > count ? 0 : Math.min(1, (major ? 0.9 : 0.6) + near * 0.4) * edge,
      transform: [
        { translateX: width / 2 + away - 1 },
        { scaleX: major ? 1.5 : 1 },
        { scaleY: (major ? 0.62 : half ? 0.46 : 0.32) + near * 0.38 },
      ],
    };
  });
  return <Animated.View style={[styles.tick, { top: height * 0.238, height: height * 0.381, backgroundColor: color }, animated]} />;
});

function Labels({ color, ...scale }: Scale & { color: string }) {
  const { position, width, spacing, height, majorEvery, min, step } = scale;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - position.value * spacing }] }));
  return (
    <Animated.View style={[styles.labels, { bottom: height / 6 }, slide]}>
      {majorsNear(scale).map((m) => (
        <Label key={m} at={m * majorEvery} position={position} spacing={spacing} width={width} color={color}>
          {String(toValue(m * majorEvery, min, step))}
        </Label>
      ))}
    </Animated.View>
  );
}

type LabelProps = { at: number; position: SharedValue<number>; spacing: number; width: number; color: string; children: string };

/** Fades as it passes under the needle, and before the edge can cut through it. */
const Label = memo(function Label({ at, position, spacing, width, color, children }: LabelProps) {
  const fade = useAnimatedStyle(() => {
    const away = Math.abs(at - position.value) * spacing;
    return { opacity: clamp((away - 14) / 22, 0, 1) * clamp((width / 2 - away - 16) / 24, 0, 1) };
  }, [at, spacing, width]);
  return (
    <Animated.Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[styles.label, { left: at * spacing - 40, color }, fade]}>
      {children}
    </Animated.Text>
  );
});

/** Over so many points the ruler fades at its two sides. */
const FADE = 56;

const styles = StyleSheet.create({
  band: { overflow: 'hidden' },
  tick: { position: 'absolute', left: 0, width: 2, transformOrigin: 'top' },
  needle: { position: 'absolute', width: 5, borderRadius: 2.5 },
  labels: { position: 'absolute', left: 0, right: 0 },
  label: { position: 'absolute', bottom: 0, width: 80, textAlign: 'center', fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
