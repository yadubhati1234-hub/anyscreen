import { useEffect } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '../../foundation';
import { arc, bump, walk } from './beats';

export type LoaderKind = 'dots' | 'ring' | 'line' | 'wave' | 'walk' | 'fold';

export type LoaderProps = {
  kind?: LoaderKind;
  /** Height of the drawing. `line` is as wide as what it is in unless you give it a width in `style`. */
  size?: number;
  color?: string;
  /** What is being waited for. Read out once. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/** Milliseconds for one round. None of them is hurried: a fast one makes the wait feel longer. */
const ROUND: Record<LoaderKind, number> = { dots: 1100, ring: 1500, line: 1500, wave: 1200, walk: 1800, fold: 1900 };

/** Something is on its way, and nobody knows how long it takes. Six drawings, each of one shape and one movement. */
export function Loader({ kind = 'dots', size = 32, color, label = 'Loading', style }: LoaderProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  /** Runs from 0 to 1, over and over. */
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    // With reduced motion it goes on, but slowly: a picture that stands still looks stuck.
    t.value = withRepeat(withTiming(1, { duration: ROUND[kind] * (still ? 3 : 1), easing: Easing.linear }), -1);
    return () => cancelAnimation(t);
  }, [kind, still, t]);
  const ink = color ?? theme.ink;
  const Drawing = DRAWINGS[kind];
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy style={[{ height: size }, kind === 'line' ? { justifyContent: 'center' } : { width: size * WIDTHS[kind] }, style]}>
      <Drawing t={t} size={size} color={ink} />
    </View>
  );
}

type Drawing = { t: SharedValue<number>; size: number; color: string };

/** Three balls that hop one after the other, and land a little flat. */
function Dots({ t, size, color }: Drawing) {
  return [0, 1, 2].map((i) => <Hop key={i} t={t} i={i} size={size} color={color} />);
}
function Hop({ t, i, size, color }: Drawing & { i: number }) {
  const d = size * 0.3;
  const style = useAnimatedStyle(() => {
    const [up, flat] = bump(t.value - i * 0.13);
    return { transform: [{ translateY: -up * (size - d) }, { scaleX: 1 + 0.22 * flat }, { scaleY: 1 - 0.26 * flat }] };
  });
  return <Animated.View style={[{ position: 'absolute', bottom: 0, left: i * size * 0.5, width: d, height: d, borderRadius: d / 2, backgroundColor: color, transformOrigin: 'bottom' }, style]} />;
}

/** An arc whose front runs ahead and whose end catches up. */
function Ring({ t, size, color }: Drawing) {
  const w = Math.max(2.5, size * 0.1);
  const path = useAnimatedProps(() => ({ d: arc(t.value, size / 2, (size - w) / 2) }));
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={(size - w) / 2} fill="none" stroke={color} strokeOpacity={0.14} strokeWidth={w} />
      <AnimatedPath animatedProps={path} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
    </Svg>
  );
}

/** A piece of line that runs through, long in the middle and short at the ends. */
function Line({ t, size, color }: Drawing) {
  const h = Math.max(3, size * 0.12);
  const style = useAnimatedStyle(() => {
    const ease = (x: number) => {
      'worklet';
      const k = Math.min(1, Math.max(0, x));
      return k * k * (3 - 2 * k);
    };
    const front = ease(t.value * 1.45);
    const back = ease(t.value * 1.45 - 0.45);
    return { left: `${back * 100}%`, width: `${(front - back) * 100}%` };
  });
  return (
    <View style={{ height: h, borderRadius: h / 2, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, height: h, backgroundColor: color, opacity: 0.16 }} />
      <Animated.View style={[{ position: 'absolute', height: h, borderRadius: h / 2, backgroundColor: color }, style]} />
    </View>
  );
}

/** Five bars that a swell runs through. */
function Wave({ t, size, color }: Drawing) {
  return [0, 1, 2, 3, 4].map((i) => <Bar key={i} t={t} i={i} size={size} color={color} />);
}
function Bar({ t, i, size, color }: Drawing & { i: number }) {
  const w = size * 0.13;
  // Its height and not its scale, so that the ends stay round.
  const style = useAnimatedStyle(() => {
    const h = size * (0.28 + 0.72 * (0.5 - 0.5 * Math.cos((t.value - i * 0.11) * 2 * Math.PI)) ** 1.6);
    return { height: h, top: (size - h) / 2 };
  });
  return <Animated.View style={[{ position: 'absolute', left: i * size * 0.23, width: w, borderRadius: w / 2, backgroundColor: color }, style]} />;
}

/** Three tiles on four places. One at a time moves into the empty one. */
function Walk({ t, size, color }: Drawing) {
  return [0, 1, 2].map((i) => <Tile key={i} t={t} i={i} size={size} color={color} />);
}
function Tile({ t, i, size, color }: Drawing & { i: number }) {
  const d = size * 0.46;
  const style = useAnimatedStyle(() => {
    const { x, y } = walk(t.value, i);
    return { transform: [{ translateX: x * (size - d) }, { translateY: y * (size - d) }] };
  });
  return <Animated.View style={[{ position: 'absolute', width: d, height: d, borderRadius: d * 0.28, borderCurve: 'continuous', backgroundColor: color }, style]} />;
}

/** A sheet that is folded in half, turned a quarter and opened again. */
function Fold({ t, size, color }: Drawing) {
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 * Math.floor(t.value * 2 + 0.5)}deg` }] }));
  const half = size / 2;
  const r = size * 0.16;
  const flap = useAnimatedStyle(() => {
    const k = (t.value * 2) % 1;
    const e = 0.5 - 0.5 * Math.cos(2 * Math.PI * k);
    return { transform: [{ perspective: size * 4 }, { rotateY: `${178 * e}deg` }], opacity: 1 - 0.45 * Math.sin(Math.PI * e) };
  });
  return (
    <Animated.View style={[{ width: size, height: size }, turn]}>
      <View style={{ position: 'absolute', left: 0, width: half + 0.5, height: size, borderTopLeftRadius: r, borderBottomLeftRadius: r, backgroundColor: color }} />
      <Animated.View style={[{ position: 'absolute', left: half, width: half, height: size, borderTopRightRadius: r, borderBottomRightRadius: r, backgroundColor: color, transformOrigin: 'left' }, flap]} />
    </Animated.View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const DRAWINGS = { dots: Dots, ring: Ring, line: Line, wave: Wave, walk: Walk, fold: Fold };
const WIDTHS = { dots: 1.3, ring: 1, line: 1, wave: 1.05, walk: 1, fold: 1 };
