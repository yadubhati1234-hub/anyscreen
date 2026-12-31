import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { isDark, shade } from './colour';
import { gradient } from './gradient';
import { useTheme } from './theme';
import { type Tones } from './tones';
import { useTones } from './useTones';

/** How far each part of the curve is lifted towards white, or lowered towards black, down the object. */
type Curve = readonly (readonly [offset: number, lift: number])[];

const BODY = {
  /** A thick cylinder: lit a third of the way down, and turning away from the light at both edges. */
  rod: [[0, -0.7], [14, -0.1], [32, 0.12], [55, 0.04], [80, -0.25], [100, -0.8]],
  /** A key or button, almost even. Any more light from above, or a line along the edge, and black looks like plastic film. */
  slab: [[0, 0.06], [100, 0.015]],
  /** A flat panel, almost even. */
  card: [[0, 0.06], [100, 0.025]],
} as const satisfies Record<string, Curve>;

/** On a dark page the edge is drawn all round, evenly, so that the object doesn't sink into it. On a light one it needs none. */
const RIM = 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.1)';

export type LacquerProps = {
  shape?: keyof typeof BODY;
  /** The corner radius of the view it fills. */
  radius?: number;
  /** The colour of the lacquer, `theme.gloss` unless you say otherwise. Everything else is worked out from it. */
  tone?: string;
};

/**
 * What solid things are made of: satin, in the theme's own colour, without a reflection painted on. Fills its parent, which
 * needs `overflow: 'hidden'` and the same corner radius.
 * Put any shadow on a view outside that one.
 */
export const Lacquer = memo(function Lacquer({ shape = 'slab', radius = 0, tone }: LacquerProps) {
  const { gloss, dark } = useTheme();
  const { at: tint } = useTones();
  // On a black page, black would only be a rim.
  const body = tone ?? (dark && gloss === '#070707' ? '#1c1c1c' : gloss);
  // Black can take a deep shade underneath. A colour turns muddy in it.
  const depth = isDark(body) ? 1 : 0.4;
  // White gets its shade from the theme's hue, where plain grey would look dirty.
  const lit = (lift: number) => (lift < 0 && body === '#ffffff' ? tint(1 + lift * 0.3) : shade(body, lift < 0 ? lift * depth : lift));
  const stops = BODY[shape].map(([at, lift]) => `${lit(lift)} ${at}%`).join(', ');
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        gradient(`linear-gradient(${shape === 'card' ? 165 : 180}deg, ${stops})`),
        { borderRadius: radius, boxShadow: dark && shape !== 'rod' ? RIM : undefined },
      ]}
    />
  );
});

/** White, for the main action on a black page. Used the same way as `Lacquer`. */
export const Porcelain = memo(function Porcelain({ radius = 0 }: { radius?: number }) {
  const { at } = useTones();
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        gradient(`linear-gradient(180deg, ${at(1)} 0%, ${at(0.985)} 46%, ${at(0.94)} 100%)`),
        { borderRadius: radius, boxShadow: PORCELAIN_RIM },
      ]}
    />
  );
});

/**
 * The main action's surface: black lacquer on a white page, white porcelain on a black one, or lacquer in the app's own
 * colour. Label it in `theme.onSlab`.
 */
export function Slab({ radius }: { radius?: number }) {
  const { slab } = useTheme();
  return slab === '#ffffff' ? <Porcelain radius={radius} /> : <Lacquer radius={radius} tone={slab} />;
}

/** The light on `Slab` from top to bottom, as the stops of a gradient, for a shape that is drawn as a path. `at` comes from `useTones()`. */
export function satin(tone: string, at: Tones['at']): [offset: number, colour: string][] {
  if (tone === '#ffffff') return [[0, at(1)], [0.46, at(0.985)], [1, at(0.94)]];
  return BODY.slab.map(([down, lift]) => [down / 100, shade(tone, lift)]);
}

const PORCELAIN_RIM = 'inset 0px 1px 0px #ffffff, inset 0px -1px 0px rgba(0,0,0,0.16)';
