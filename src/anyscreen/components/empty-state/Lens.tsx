import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { gradient, Lacquer, shade, spring, ThemeScope, useTheme, useTilt } from '../../foundation';
import { type ArtProps, usePoke } from './usePoke';

export type LensProps = ArtProps & {
  /** The small print. It can only be read through the glass. */
  print?: string;
};

/** A magnifying glass over small print, which says that there is nothing to find. */
export function Lens({ size = 210, haptics = true, print = 'not here, ' }: LensProps) {
  const theme = useTheme();
  const tilt = useTilt();
  const k = size / 200;
  /** Degrees around the end of the handle, away from where it rests. */
  const swing = useSharedValue(0);
  const near = useSharedValue(0);
  const lids = useSharedValue(0);

  const jokes = [
    // Goes over all of it once more, to be sure.
    () => {
      swing.value = withSequence(
        withSpring(-9, SWING),
        withTiming(27, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withSpring(0, SWING),
      );
    },
    // Looks at you instead.
    () => {
      near.value = withSequence(withSpring(1, LEAN), withDelay(420, withSpring(0, LEAN)));
    },
    // Blinks, twice.
    () => {
      const shut = withTiming(1, { duration: 80 });
      const open = withTiming(0, { duration: 130 });
      lids.value = withSequence(shut, open, withDelay(90, withTiming(1, { duration: 80 })), withTiming(0, { duration: 170 }));
    },
    // Was there something? No.
    () => {
      swing.value = withSequence(withSpring(17, SWING), withDelay(160, withSpring(-8, SNATCH)), withDelay(200, withSpring(0, SWING)));
    },
  ];
  const poke = usePoke(jokes, () => {
    swing.value = 24;
    swing.value = withDelay(160, withSpring(0, SWING));
  }, haptics);

  /** The middle of the glass. */
  const middle = useDerivedValue(() => {
    const a = ((REST + swing.value + tilt.x.value * 5) * Math.PI) / 180;
    return { x: PIVOT.x + ARM * Math.cos(a), y: PIVOT.y + ARM * Math.sin(a) };
  });
  const closer = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.16 * near.value }] }));
  // The ring is moved and never turned, so the light on it stays where the light is.
  const ring = useAnimatedStyle(() => ({
    transform: [{ translateX: (middle.value.x - RADIUS) * k }, { translateY: (middle.value.y - RADIUS) * k }],
  }));
  const handle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${REST + swing.value + tilt.x.value * 5 - 180}deg` }],
  }));
  // What is under the middle of the glass stays there, and everything else moves away from it.
  const inside = useAnimatedStyle(() => ({
    transform: [
      { translateX: (RADIUS - RIM - (middle.value.x - PAPER.x) * POWER) * k },
      { translateY: (RADIUS - RIM - (middle.value.y - PAPER.y) * POWER) * k },
    ],
  }));
  const upper = useAnimatedStyle(() => ({ transform: [{ translateY: -(1 - lids.value) * GLASS * k }] }));
  const lower = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - lids.value) * GLASS * k }] }));

  const glass = GLASS * 2 * k;
  const pitch = LINE * POWER * k;
  return (
    <Pressable accessible={false} onPress={poke} style={{ width: size * 1.2, height: size }}>
      {LENGTHS.map((length, i) => (
        <View
          key={i}
          style={[
            styles.line,
            { left: PAPER.x * k, top: (PAPER.y + (i + 0.5) * LINE) * k, width: length * k, height: 1.6 * k, backgroundColor: theme.faint },
          ]}
        />
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, styles.lens, closer]}>
        <Animated.View
          style={[
            styles.handle,
            {
              left: (PIVOT.x - 4) * k,
              top: (PIVOT.y - HANDLE / 2) * k,
              width: (ARM - RADIUS + 8) * k,
              height: HANDLE * k,
              marginLeft: -(ARM - RADIUS + 4) * k,
              borderRadius: (HANDLE / 2) * k,
              boxShadow: SHADOW,
            },
            handle,
          ]}
        >
          <View style={[styles.clip, { borderRadius: (HANDLE / 2) * k }]}>
            <ThemeScope theme={{ gloss: RUBBER }}><Lacquer shape="rod" radius={(HANDLE / 2) * k} /></ThemeScope>
            {theme.dark ? <View style={[StyleSheet.absoluteFill, { borderRadius: (HANDLE / 2) * k, boxShadow: OUTLINE }]} /> : null}
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.ring,
            { width: RADIUS * 2 * k, height: RADIUS * 2 * k, borderRadius: RADIUS * k, boxShadow: SHADOW },
            ring,
          ]}
        >
          <View style={[styles.clip, { borderRadius: RADIUS * k }]}>
            <ThemeScope theme={{ gloss: RUBBER }}><Lacquer radius={RADIUS * k} /></ThemeScope>
            <View style={[StyleSheet.absoluteFill, { borderRadius: RADIUS * k, boxShadow: theme.dark ? EDGE.dark : EDGE.light }]} />
          </View>
          <View
            style={[styles.glass, { left: RIM * k, top: RIM * k, width: glass, height: glass, borderRadius: glass / 2, backgroundColor: theme.ground }]}
          >
            <Animated.View style={[styles.paper, { width: size * POWER }, inside]}>
              {LENGTHS.map((length, i) => (
                <View key={i} style={[styles.row, { top: i * pitch, width: length * POWER * k, height: pitch }]}>
                  <Text allowFontScaling={false} style={[styles.print, { lineHeight: pitch, fontSize: pitch * 0.62, color: theme.ink }]}>
                    {print.repeat(Math.ceil(60 / print.length)).slice((i * 3) % print.length)}
                  </Text>
                </View>
              ))}
            </Animated.View>
            <View style={[StyleSheet.absoluteFill, { borderRadius: glass / 2 }, theme.dark ? SHINE.dark : SHINE.light]} />
            {[upper, lower].map((lid, i) => (
              <Animated.View
                key={i}
                style={[
                  styles.lid,
                  { height: GLASS * k + 1, backgroundColor: shade(RUBBER, 0.07) },
                  i ? styles.lower : styles.upper,
                  lid,
                ]}
              />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

// All on a field 200 high and 240 wide.
const PIVOT = { x: 226, y: 190 };
const ARM = 150;
const RADIUS = 62;
const RIM = 9;
const GLASS = RADIUS - RIM;
const HANDLE = 19;
/** Up and to the left. */
const REST = 213;
const PAPER = { x: 4, y: 18 };
const LINE = 13;
const POWER = 2;
const LENGTHS = [188, 176, 192, 168, 184, 190, 172, 186, 180, 96];

const SWING = { ...spring(0.62, 0.62), energyThreshold: 1e-3 };
/** A sudden look back. */
const SNATCH = { ...spring(0.22, 0.8), energyThreshold: 1e-3 };
const LEAN = { ...spring(0.42, 0.82), energyThreshold: 1e-3 };

const SHADOW = '0px 2px 4px rgba(0,0,0,0.22), 0px 16px 26px -8px rgba(0,0,0,0.42)';
const OUTLINE = 'inset 0px 0px 0px 1px rgba(255,255,255,0.3)';
const EDGE = {
  light: 'inset 2px 3px 3px rgba(255,255,255,0.75), inset 0px -2px 2px rgba(255,255,255,0.28)',
  dark: 'inset 2px 3px 3px rgba(255,255,255,0.8), inset 0px 0px 0px 1px rgba(255,255,255,0.34)',
};
/** The glass is thick at its edge, and has the window in it. */
const SHINE = {
  light: {
    ...gradient('linear-gradient(155deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 74%, rgba(0,0,0,0.08) 100%)'),
    boxShadow: 'inset 0px 3px 7px rgba(0,0,0,0.38), inset 0px 0px 0px 1px rgba(0,0,0,0.5)',
  },
  dark: {
    ...gradient('linear-gradient(155deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.02) 36%, rgba(255,255,255,0) 74%, rgba(255,255,255,0.1) 100%)'),
    boxShadow: 'inset 0px 0px 0px 1px rgba(255,255,255,0.3)',
  },
};

/** Dark rubber, the same in every theme. */
const RUBBER = '#2c3038';

const styles = StyleSheet.create({
  line: { position: 'absolute' },
  lens: { transformOrigin: '40% 50%' },
  handle: { position: 'absolute', transformOrigin: 'right' },
  ring: { position: 'absolute', left: 0, top: 0 },
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  glass: { position: 'absolute', overflow: 'hidden' },
  paper: { position: 'absolute', left: 0, top: 0 },
  row: { position: 'absolute', left: 0, overflow: 'hidden' },
  // Far wider than its row, so that it is cut by the edge and never wrapped.
  print: { width: 1400, fontWeight: '500', includeFontPadding: false },
  lid: { position: 'absolute', left: 0, right: 0 },
  upper: { top: 0 },
  lower: { bottom: 0 },
});
