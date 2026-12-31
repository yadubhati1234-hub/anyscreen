import { type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { gradient, Lacquer, mod, shade, spring, springs, ThemeScope, useTheme, useTilt } from '../../foundation';
import { type ArtProps, usePoke } from './usePoke';

/** Two ends of a cable, each from its own side of the screen, that don't manage to meet. */
export function Cable({ size = 210, haptics = true }: ArtProps) {
  const tilt = useTilt();
  const [width, setWidth] = useState(0);
  const k = size / 200;
  /** 0 is where they rest, 1 where they would touch, below 0 is back towards the edge. */
  const plug = useSharedValue(-5);
  const socket = useSharedValue(-5);
  /** 1 is one passing over the other. */
  const miss = useSharedValue(0);
  const roll = useSharedValue(0);

  const home = (after: number) => withDelay(after, withSpring(0, CALM));
  const jokes = [
    // Both go for it, and pass each other.
    () => {
      miss.value = withSequence(withSpring(1, REACH), home(260));
      for (const end of [plug, socket]) end.value = withSequence(withDelay(50, withSpring(2.8, REACH)), home(200));
    },
    // The wrong way up. Turned over: also the wrong way up.
    () => {
      const bump = () => withSequence(withTiming(1, { duration: 130 }), withSpring(0.1, KNOCK));
      socket.value = withSequence(withSpring(1, CALM), home(1300));
      plug.value = withSequence(withDelay(160, bump()), withDelay(200, bump()), withDelay(200, bump()), home(0));
      const turned = Math.round(roll.value);
      roll.value = withSequence(withDelay(460, withSpring(turned + 1, ROLL)), withDelay(330, withSpring(turned + 2, ROLL)));
    },
    // One is keen, the other would rather not.
    () => {
      plug.value = withSequence(withSpring(2.3, CALM), home(260));
      socket.value = withDelay(90, withSequence(withSpring(-1.6, CALM), home(360)));
    },
  ];
  const poke = usePoke(jokes, () => {
    plug.value = withDelay(120, withSpring(0, springs.settle));
    socket.value = withDelay(190, withSpring(0, springs.settle));
  }, haptics);

  const ends = { k, width, miss, tilt: tilt.x };
  return (
    <Pressable
      accessible={false}
      onPress={poke}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.field, { height: size }]}
    >
      {width ? (
        <>
          <End {...ends} side={1} reach={socket}>
            <View style={[styles.collar, { left: -7 * k, width: 12 * k, height: 30 * k, borderRadius: 2.5 * k }, STEEL]}>
              <View style={[styles.mouth, { width: 2.5 * k, height: 22 * k }]} />
            </View>
            <Shell wide={78} high={58} k={k} />
          </End>
          <End {...ends} side={-1} reach={plug}>
            <Turning roll={roll} style={[styles.tongue, { right: -25 * k, width: 28 * k, height: 20 * k, borderRadius: 3 * k }, STEEL]}>
              <View style={[styles.slot, { left: 12 * k, width: 6 * k, height: 5 * k }]} />
            </Turning>
            <Shell wide={72} high={44} k={k} roll={roll} />
          </End>
        </>
      ) : null}
    </Pressable>
  );
}

type EndProps = {
  k: number;
  width: number;
  miss: SharedValue<number>;
  tilt: SharedValue<number>;
  /** -1 comes from the left, 1 from the right. */
  side: -1 | 1;
  reach: SharedValue<number>;
  children: ReactNode;
};

/** One end: the cable from the edge of the screen, and what is on it. */
function End({ k, width, miss, tilt, side, reach, children }: EndProps) {
  const theme = useTheme();
  /** Where the back of the plug or socket is, and how far it leans. */
  const pose = (at: number, over: number, leaning: number) => {
    'worklet';
    const x = width / 2 + side * (112 - 21 * at) * k;
    const y = middle(k) + side * (17 * (1 - Math.min(1, Math.max(0, at))) - over * -44 + leaning * 9) * k;
    return { x, y, lean: side * (-9 + 9 * Math.min(1, Math.max(-1, at))) - over * 7 };
  };
  const body = useAnimatedStyle(() => {
    const { x, y, lean } = pose(reach.value, miss.value, tilt.value);
    return { transform: [{ translateX: x }, { translateY: y }, { rotate: `${lean}deg` }] };
  });
  const cable = useAnimatedProps(() => {
    const { x, y, lean } = pose(reach.value, miss.value, tilt.value);
    const edge = side < 0 ? -20 : width + 20;
    const from = middle(k) + side * -46 * k;
    // It leaves the plug in a straight line, and hangs from there.
    const a = (lean * Math.PI) / 180;
    const pull = 46 * k;
    const out = { x: x + side * pull * Math.cos(a), y: y + side * pull * Math.sin(a) };
    return { d: `M${edge} ${from}C${edge - side * 50 * k} ${from} ${out.x} ${out.y} ${x - side * 4 * k} ${y}` };
  });
  const lines = [
    { width: 11, colour: shade(RUBBER, theme.dark ? 0.3 : 0.12), down: 0 },
    { width: 9, colour: RUBBER, down: 0.4 },
    { width: 1.4, colour: 'rgba(255,255,255,0.72)', down: -2.6 },
  ];
  return (
    <>
      <View style={StyleSheet.absoluteFill}>
        <Svg width={width} height={200 * k}>
          {lines.map((line) => (
            <AnimatedPath
              key={line.width}
              animatedProps={cable}
              fill="none"
              stroke={line.colour}
              strokeWidth={line.width * k}
              transform={`translate(0 ${line.down * k})`}
            />
          ))}
        </Svg>
      </View>
      <Animated.View style={[styles.end, body]}>
        <View style={[styles.hold, side < 0 ? styles.fromLeft : styles.fromRight]}>{children}</View>
      </Animated.View>
    </>
  );
}

/** The middle of the field. */
function middle(k: number) {
  'worklet';
  return 100 * k;
}

function Shell({ wide, high, k, roll }: { wide: number; high: number; k: number; roll?: SharedValue<number> }) {
  const radius = 13 * k;
  return (
    <View style={{ width: wide * k, height: high * k, borderRadius: radius, boxShadow: SHADOW }}>
      <Turning roll={roll} style={[styles.clip, { borderRadius: radius }]}>
        <ThemeScope theme={{ gloss: RUBBER }}>
          <Lacquer radius={radius} />
        </ThemeScope>
      </Turning>
    </View>
  );
}

/** Turned over along the cable, by half a turn for every 1. Both sides look the same, and are lit from above. */
function Turning({ roll, style, children }: { roll?: SharedValue<number>; style: StyleProp<ViewStyle>; children: ReactNode }) {
  const turned = useAnimatedStyle(() => {
    const part = mod(roll?.value ?? 0, 1);
    return { transform: [{ perspective: 500 }, { rotateX: `${(part < 0.5 ? part : part - 1) * 180}deg` }] };
  });
  return <Animated.View style={[style, turned]}>{children}</Animated.View>;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const REACH = { ...spring(0.4, 0.8), energyThreshold: 1e-3 };
const CALM = { ...spring(0.42, 0.82), energyThreshold: 1e-3 };
/** Hard against hard. */
const KNOCK = { ...spring(0.24, 0.7), energyThreshold: 1e-3 };
const ROLL = { ...spring(0.32, 0.86), energyThreshold: 1e-3 };

const SHADOW = '0px 2px 4px rgba(0,0,0,0.24), 0px 16px 24px -8px rgba(0,0,0,0.42)';
const STEEL = {
  ...gradient('linear-gradient(180deg, #f6f6f6 0%, #c4c4c4 30%, #ededed 52%, #8e8e8e 100%)'),
  boxShadow: 'inset 0px 0px 0px 0.5px rgba(0,0,0,0.4)',
};

/** Dark rubber, the same in every theme. */
const RUBBER = '#2c3038';

const styles = StyleSheet.create({
  field: { alignSelf: 'stretch' },
  end: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  hold: { position: 'absolute', height: 0, justifyContent: 'center' },
  fromLeft: { left: 0 },
  fromRight: { right: 0 },
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  collar: { position: 'absolute', justifyContent: 'center' },
  // The edge of the hole, seen from the side.
  mouth: { backgroundColor: '#2a2a2a' },
  tongue: { position: 'absolute' },
  slot: { position: 'absolute', top: '36%', backgroundColor: '#2a2a2a' },
});
