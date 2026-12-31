import { type ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';

import { mix, progress, shadows } from '../../foundation';
import { awayOf } from './throw';

/** What moves in a card: where its middle is, how far it is turned, and whether it is off the pile, 0 to 1. */
export type Motion = Record<'x' | 'y' | 'turn' | 'lift', SharedValue<number>>;

/** How far each card shows below the one on top of it. */
export const STEP = 13;

type TicketProps = ViewProps & {
  motion: Motion;
  /** The cards lying on top of this one. */
  ahead: Motion[];
  paper: string;
  /** Degrees it lies askew in the pile. It is straight by the time it is on top. */
  askew: number;
  width: number;
  height: number;
  children: ReactNode;
};

/** One card. How deep it lies follows from how far the ones above it have gone. */
export function Ticket({ motion, ahead, paper, askew, width, height, children, ...rest }: TicketProps) {
  const { x, y, turn, lift } = motion;
  const depth = useDerivedValue(() => {
    let above = 0;
    for (const card of ahead) above += 1 - awayOf(card.x.value, width);
    return above;
  });
  const place = useAnimatedStyle(() => {
    const scale = 1 - depth.value * 0.035;
    return {
      // The fourth lies hidden behind the third, and comes out from there as the first one goes.
      opacity: progress(depth.value, 3, 2.8),
      transform: [
        { translateX: x.value },
        { translateY: y.value + Math.min(depth.value, 2) * STEP + ((1 - scale) * height) / 2 },
        { rotate: `${turn.value + mix(0, askew, Math.min(depth.value, 1))}deg` },
        { scale },
      ],
    };
  });
  const lifted = useAnimatedStyle(() => ({ opacity: lift.value }));

  return (
    <Animated.View {...rest} style={[styles.card, { width, height }, place]}>
      <View style={[styles.fill, { boxShadow: shadows.resting }]} />
      <Animated.View style={[styles.fill, { boxShadow: shadows.lifted }, lifted]} />
      <View style={[styles.fill, styles.body, { backgroundColor: paper }]}>{children}</View>
      <View pointerEvents="none" style={[styles.fill, styles.edge]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: 0, top: 0, userSelect: 'none' },
  // Cut with a knife, so the corners are only just not sharp.
  fill: { ...StyleSheet.absoluteFill, borderRadius: 4 },
  body: { overflow: 'hidden' },
  // The thickness of the card, in the shade.
  edge: { boxShadow: 'inset 0px -1.5px 0px rgba(0,0,0,0.2)' },
});
