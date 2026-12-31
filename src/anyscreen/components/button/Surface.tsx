import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { alpha, gradient, mix, Slab, useTheme } from '../../foundation';
import { lapOf, pointAt, type Rim } from './rim';

export type ButtonKind = 'main' | 'quiet' | 'bare';

export type SurfaceProps = {
  kind: ButtonKind;
  rim: Rim;
  disabled: boolean;
  /** Set from the first wait on. Until then there is nothing to draw but the surface. */
  lit: boolean;
  /** 0 to 1, how much of the light is on its way round. */
  away: SharedValue<number>;
  /** How many times round it is. */
  lap: SharedValue<number>;
};

/**
 * What a button is made of. While it waits, a light travels round the rim: a soft spot under a cover that is a little
 * smaller than the button, so that only the edge shows it.
 */
export function Surface({ kind, rim, disabled, lit, away, lap }: SurfaceProps) {
  const theme = useTheme();
  const main = kind === 'main' && !disabled;
  const { width, height, radius } = rim;
  const body = main ? <Slab radius={radius} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(theme.ink, theme.dark ? 0.1 : 0.06) }]} />;
  if (!lit || width === 0) return <View style={[styles.clip, { borderRadius: radius }]}>{body}</View>;

  const colour = main ? theme.onSlab : theme.ink;
  // On a solid key the light runs just inside the edge. On the edge itself, white light would eat into a white page.
  const edge = main ? 3.5 : 0;
  const track = { width: width - 2 * edge, height: height - 2 * edge, radius: radius - edge };
  return (
    <View style={[styles.clip, { borderRadius: radius }]}>
      {body}
      <Inset by={edge} rim={rim}>
        <Spot rim={track} away={away} lap={lap} colour={colour} strength={1} />
      </Inset>
      <Inset by={edge + LINE} rim={rim}>
        <View style={{ position: 'absolute', left: -edge - LINE, top: -edge - LINE, width, height }}>{body}</View>
      </Inset>
      {/* White light also spills on to the face. On a light button the mark is dark, and there it would look like a smudge. */}
      {colour === '#ffffff' ? <Spot rim={rim} away={away} lap={lap} colour={colour} strength={0.12} /> : null}
    </View>
  );
}

function Inset({ by, rim, children }: { by: number; rim: Rim; children: ReactNode }) {
  return (
    <View style={[styles.inset, { left: by, top: by, right: by, bottom: by, borderRadius: Math.max(0, rim.radius - by) }]}>{children}</View>
  );
}

type SpotProps = { rim: Rim; away: SharedValue<number>; lap: SharedValue<number>; colour: string; strength: number };

function Spot({ rim, away, lap, colour, strength }: SpotProps) {
  const still = useReducedMotion();
  // Never so large that the far edge catches it as well.
  const size = Math.min(rim.height * 1.9, lapOf(rim) * 0.23);
  const style = useAnimatedStyle(() => {
    // With reduced motion the whole rim is lit, and nothing goes round.
    if (still) return { opacity: strength === 1 ? away.value * 0.7 : 0 };
    const { x, y } = pointAt(lap.value, rim);
    // The lamp hangs above, so the light is fainter along the bottom.
    const height = mix(1, 0.8, y / rim.height);
    return { opacity: away.value * strength * height, transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }] };
  });
  if (still) return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colour }, style]} />;
  return (
    <Animated.View
      style={[
        styles.spot,
        { width: size, height: size, borderRadius: size / 2 },
        glow(colour),
        style,
      ]}
    />
  );
}

/** Words alone have no rim, so there the light runs along under them. */
export function Underline({ width, away, lap, colour }: { width: number; away: SharedValue<number>; lap: SharedValue<number>; colour: string }) {
  const still = useReducedMotion();
  const size = Math.max(40, width * 0.7);
  const style = useAnimatedStyle(() => ({
    opacity: away.value,
    transform: [{ translateX: still ? 0 : mix(-size, width, lap.value % 1) }],
  }));
  return (
    <View style={styles.under}>
      {still ? (
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colour }, style]} />
      ) : (
        <Animated.View style={[styles.spot, { top: -size / 2, width: size, height: size }, glow(colour), style]} />
      )}
    </View>
  );
}

const glow = (colour: string) =>
  gradient(`radial-gradient(circle, ${alpha(colour, 1)} 0%, ${alpha(colour, 0.8)} 22%, ${alpha(colour, 0.24)} 48%, ${alpha(colour, 0)} 70%)`);

/** How thick the light is. */
const LINE = 2;

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderCurve: 'continuous' },
  inset: { position: 'absolute', overflow: 'hidden', borderCurve: 'continuous' },
  under: { position: 'absolute', left: 0, right: 0, top: '50%', marginTop: 13, height: 2, overflow: 'hidden' },
  spot: { position: 'absolute', left: 0, top: 0 },
});
