import { useId, useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { shade, spring, springs, useTheme, useTilt } from '../../foundation';
import { type Faces, facesOf, FOOT } from './solid';
import { type ArtProps, usePoke } from './usePoke';

/** A box with its lid open and nothing in it. */
export function Box({ size = 210, haptics = true }: ArtProps) {
  const theme = useTheme();
  const tilt = useTilt();
  const lid = useSharedValue(0);
  const turn = useSharedValue(0);
  /** 1 is upside down. */
  const over = useSharedValue(0);
  const lift = useSharedValue(0);
  const rattle = useSharedValue(0);
  const speck = useSharedValue(0);

  const jokes = [
    // Shuts, thinks about it, and looks again. Still nothing.
    () => {
      lid.value = withSequence(withSpring(0, SHUT), withDelay(320, withSpring(OPEN, CREAK)));
      lift.value = withDelay(130, withSequence(withTiming(0.025, { duration: 60 }), withSpring(0, springs.settle)));
    },
    // Mutters.
    () => {
      lid.value = withSequence(...[34, 62, 22, 48, 14].map((to) => withTiming(to, { duration: 105 })), withSpring(OPEN, springs.pop));
    },
    // Turns over and shakes. One speck of dust comes out.
    () => {
      speck.value = 0;
      over.value = withSequence(withSpring(1, FLIP), withDelay(520, withSpring(0, FLIP)));
      lift.value = withSequence(withSpring(1, FLIP), withDelay(520, withSpring(0, FLIP)));
      rattle.value = withDelay(430, withSequence(...[1, -1, 1, -1, 0].map((to) => withTiming(to, { duration: 80 }))));
      speck.value = withDelay(560, withTiming(1, { duration: 700 }));
    },
    // Shows its other side. Nothing there either.
    () => {
      turn.value = withSpring(turn.value > 180 ? 0 : 360, TURN);
    },
  ];
  const poke = usePoke(jokes, () => {
    lid.value = withDelay(260, withSpring(OPEN, CREAK));
  }, haptics);

  const faces = useDerivedValue(() => facesOf({ lid: Math.max(0, lid.value), yaw: YAW + tilt.x.value * 9 + turn.value }));
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift.value * size * 0.28 + rattle.value * size * 0.035 },
      { rotate: `${over.value * 180 + rattle.value * 5}deg` },
    ],
  }));
  const unit = size / 200;
  const foot = {
    width: FOOT.width * unit,
    height: FOOT.height * unit,
    left: (FOOT.x - FOOT.width / 2) * unit,
    top: (FOOT.y - FOOT.height / 2) * unit,
  };
  const ground = useAnimatedStyle(() => ({
    opacity: 1 - 0.75 * Math.min(1, Math.max(0, lift.value)),
    // The light comes from the upper left, so the shadow leaves on the other side.
    transform: [
      { translateX: 4 * unit },
      { translateY: 3 * unit },
      { scaleY: FOOT.flat },
      { rotate: `${-(YAW + tilt.x.value * 9 + turn.value)}deg` },
    ],
  }));
  const dust = useAnimatedStyle(() => ({
    opacity: speck.value > 0 && speck.value < 1 ? 1 : 0,
    transform: [
      { translateX: Math.sin(speck.value * 9) * size * 0.03 },
      // It falls as dust does: at one speed.
      { translateY: speck.value * size * 0.5 },
    ],
  }));

  const id = useId();
  const paint = useMemo(() => paintOf(BOARD), []);
  // The cut edge of the board, facing the light. On a black page it has to draw the outline too.
  const rim = shade(BOARD, 0.4);
  return (
    <Pressable accessible={false} onPress={poke} style={{ width: size, height: size }}>
      {theme.dark ? null : <Animated.View style={[styles.foot, foot, ground]} />}
      <Animated.View style={[styles.body, { left: -size * 0.15, top: -size * 0.15 }, body]}>
        {/* Some room on every side, for the corners when it turns. */}
        <Svg width={size * 1.3} height={size * 1.3} viewBox="-30 -30 260 260">
          <Defs>
            {Object.entries(paint).map(([name, { to, stops }]) => (
              <LinearGradient key={name} id={id + name} x1="0" y1="0" x2={to[0]} y2={to[1]}>
                {stops.map(([at, color, see]) => (
                  <Stop key={at} offset={at} stopColor={color} stopOpacity={see ?? 1} />
                ))}
              </LinearGradient>
            ))}
          </Defs>
          <Half of={faces} part="lid" when="far" id={id} rim={rim} />
          <Half of={faces} part="body" id={id} rim={rim} />
          <Half of={faces} part="lid" when="near" id={id} rim={rim} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.speck, { left: size * 0.7, top: size * 0.42, backgroundColor: theme.ink }, dust]} />
    </Pressable>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Part = 'body' | 'lid';
type HalfProps = {
  of: SharedValue<Faces>;
  part: Part;
  /** Paths can't change places, so the lid is there twice, behind the box and in front of it, and one of them is empty. */
  when?: 'near' | 'far';
  id: string;
  rim: string;
};

/** The box or its lid, from the inside out. */
function Half({ rim, id, ...rest }: HalfProps) {
  const face = (name: keyof Faces[Part], fill = `url(#${id}${name})`) => <Face {...rest} name={name} fill={fill} />;
  return (
    <>
      {face('floor', `url(#${id}${rest.part === 'lid' ? 'ceiling' : 'floor'})`)}
      {face('flank')}
      {face('wall')}
      {face('rim', rim)}
      {face('cover')}
      {face('side')}
      {face('front')}
      <Face {...rest} name="edge" />
    </>
  );
}

type FaceProps = Omit<HalfProps, 'id' | 'rim'> & { name: keyof Faces[Part]; fill?: string };

function Face({ of, part, when, name, fill }: FaceProps) {
  // Some platforms refuse an empty path.
  const d = useAnimatedProps(() => {
    const here = !when || of.value.near === (when === 'near');
    return { d: (here && of.value[part][name]) || 'M0 0' };
  });
  return (
    <AnimatedPath
      animatedProps={d}
      fill={fill ?? 'none'}
      fillRule="evenodd"
      // A hair of its own colour closes the seams between faces.
      stroke={fill ? (name === 'strip' || name === 'window' ? undefined : fill) : 'rgba(255,255,255,0.7)'}
      strokeWidth={fill ? 0.5 : 0.9}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

type Paint = { to: [x: number, y: number]; stops: [at: number, color: string, see?: number][] };

/** Cardboard, the same in every theme. */
const BOARD = '#d2a56d';

/** Brown outside and in, and darker the farther the light has to reach. */
function paintOf(board: string): Record<string, Paint> {
  const tone = (by: number) => shade(board, by);
  return {
    front: { to: [0.1, 1], stops: [[0, tone(0.1)], [0.4, tone(0.02)], [1, tone(-0.06)]] },
    side: { to: [0.2, 1], stops: [[0, tone(-0.14)], [0.55, tone(-0.2)], [1, tone(-0.27)]] },
    cover: { to: [1, 0.6], stops: [[0, tone(0.16)], [0.52, tone(0.12)], [1, tone(0.05)]] },
    ceiling: { to: [0.35, 1], stops: [[0, tone(0.34)], [0.6, tone(0.26)], [1, tone(0.12)]] },
    wall: { to: [0.1, 1], stops: [[0, tone(0.14)], [0.35, tone(-0.02)], [1, tone(-0.26)]] },
    flank: { to: [0, 1], stops: [[0, tone(-0.08)], [1, tone(-0.38)]] },
    floor: { to: [0.6, 1], stops: [[0, tone(-0.24)], [1, tone(-0.4)]] },
  };
}

/** Degrees. */
const OPEN = 106;
const YAW = -27;
/** A lid falls shut faster than it is opened, and doesn't bounce on felt. */
const SHUT = { ...spring(0.24, 1), energyThreshold: 1e-4 };
const CREAK = spring(0.7, 0.62);
const FLIP = { ...spring(0.5, 0.86), energyThreshold: 1e-4 };
/** It is heavy, and is turned by hand. */
const TURN = spring(1.1, 0.88);

const styles = StyleSheet.create({
  foot: {
    position: 'absolute',
    // A shadow is empty where its view is, and a corner of that can be seen beside the box.
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.2)',
    boxShadow: '0px 0px 14px rgba(0,0,0,0.26), 0px 0px 30px 4px rgba(0,0,0,0.2), 0px 0px 64px 12px rgba(0,0,0,0.12)',
  },
  body: { position: 'absolute', transformOrigin: '50% 59%' },
  speck: { position: 'absolute', width: 5, height: 5, borderRadius: 2.5 },
});
