import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { fling, isDark, mix, progress, shade, shadows, spring, springs, useTheme } from '../../foundation';
import { BALL, ballPath, bowPath, BREAK, centreOf, hang, hangingPath, puddlePath, reachOf, risen, stubPath } from './hanging';

/** `attached` to the edge, `loose` in the hand, `waiting` for the refresh, `landing` on the first row. */
type Phase = 'attached' | 'loose' | 'waiting' | 'landing';

/** Everything the drop does by itself. Where it is comes from `gap`, which belongs to the hand. */
export function useDrop(gap: SharedValue<number>) {
  const phase = useSharedValue<Phase>('attached');
  /** How much of its skin has grown back after the ball touched the edge again. */
  const heal = useSharedValue(1);
  /** The two ends of the broken neck: what is left on the edge, and on the ball, from its centre. */
  const stub = useSharedValue(0);
  const reach = useSharedValue(BALL);
  /** Taller than it is wide above 1, flatter below. */
  const tall = useSharedValue(1);
  const kick = useSharedValue(0);
  const sway = useSharedValue(0);
  /** 0 at the end of the pull, 1 in the middle of the gap. */
  const settled = useSharedValue(0);
  /** Runs from 0 to 2π and round again while it waits. */
  const spin = useSharedValue(0);
  const fallen = useSharedValue(0);
  const wide = useSharedValue(BALL);

  /** `pulled` when a hand did it, and there is a neck to break. */
  const breakOff = (pulled: boolean) => {
    'worklet';
    phase.value = 'loose';
    settled.value = 0;
    fallen.value = 0;
    wide.value = BALL;
    spin.value = 0;
    tall.value = 1;
    if (!pulled) return;
    const { bend } = hang(BREAK);
    stub.value = bend;
    stub.value = withSpring(0, RECOIL);
    reach.value = BREAK - BALL - bend;
    reach.value = withSpring(BALL, { ...RECOIL, overshootClamping: true });
    // The tail runs into the ball from above and flattens it, once most of it is in.
    tall.value = withDelay(40, fling(1, { ...WOBBLE, velocity: -5.5 }));
    kick.value = fling(0, { ...WOBBLE, velocity: 170 });
  };

  const touchAgain = () => {
    'worklet';
    phase.value = 'attached';
    heal.value = 0;
    heal.value = withSpring(1, springs.snap);
  };

  const wait = () => {
    'worklet';
    settled.value = withSpring(1, springs.settle);
    spin.value = withRepeat(withTiming(2 * Math.PI, { duration: TURN, easing: Easing.linear }), -1);
  };

  const fall = (landed: () => void, time = FALL) => {
    'worklet';
    cancelAnimation(spin);
    fallen.value = withTiming(1, { duration: time, easing: Easing.in(Easing.quad) }, () => {
      wide.value = withSpring(1e3, SPREAD);
      landed();
    });
  };

  return { phase, heal, stub, reach, tall, kick, sway, settled, spin, fallen, wide, breakOff, touchAgain, wait, fall };
}

type DropProps = { drop: ReturnType<typeof useDrop>; gap: SharedValue<number>; tone: string; /** It comes up out of the water instead of hanging down. Drawn upside down, with the surface as its edge. */ rises?: boolean };

export function Drop({ drop, gap, tone, rises = false }: DropProps) {
  const { phase, heal, stub, reach, tall, kick, sway, settled, spin, fallen, wide } = drop;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const middle = width / 2;

  /** Where the ball is and what shape it has. */
  const ball = useDerivedValue(() => {
    if (phase.value === 'attached') {
      const pulled = reachOf(gap.value);
      return { x: middle, y: pulled - BALL, tall: 1, seen: pulled > BALL * 2 };
    }
    const waiting = phase.value === 'waiting' ? settled.value : 0;
    // It sags twice in every turn, and is quicker to come back up than to give in.
    const sag = waiting * Math.sin(spin.value * 2 + 0.5 * Math.sin(spin.value * 2));
    const centre = centreOf(gap.value, settled.value);
    const y = rises ? mix(risen(centre) + HOVER * settled.value, -BALL * 1.6, fallen.value) : mix(centre, gap.value - BALL, fallen.value);
    return {
      x: middle + sway.value * (1 - fallen.value),
      y: y + kick.value + sag * 2.5,
      tall: tall.value * (1 - 0.055 * sag) * (1 + 0.12 * Math.sin(Math.PI * fallen.value)),
      seen: wide.value <= BALL,
    };
  });

  const body = useAnimatedProps(() => {
    const { x, y, tall: height, seen } = ball.value;
    if (phase.value === 'attached') return { d: hangingPath(middle, reachOf(gap.value), heal.value) };
    if (!seen && rises) return { d: '' };
    if (!seen) return { d: puddlePath(middle, gap.value, Math.min(wide.value, middle)) };
    return { d: ballPath(x, y, reach.value, height) };
  });
  const rest = useAnimatedProps(() => ({ d: stubPath(middle, stub.value) }));
  const bow = useAnimatedProps(() => {
    const { x, y, tall: height, seen } = ball.value;
    return { d: seen && phase.value !== 'attached' ? bowPath(x, y, height, rises ? -1 : 1) : '' };
  });

  const shadow = useAnimatedStyle(() => {
    const { x, y, tall: height, seen } = ball.value;
    return {
      opacity: seen && phase.value !== 'attached' ? 1 - fallen.value : 0,
      transform: [{ translateX: x - BALL }, { translateY: y - BALL }, { scaleX: 1 / height }, { scaleY: height }],
    };
  });
  // It has become the line above the first row. What is left of it goes as it reaches both sides.
  const whole = useAnimatedStyle(() => ({ opacity: 1 - progress(wide.value, middle * 0.8, middle * 2) }));

  // Black on a black page needs an edge.
  const rim = theme.dark && isDark(tone) ? 'rgba(255,255,255,0.3)' : 'none';
  return (
    <View style={[styles.layer, rises && { left: -middle, width, transform: [{ scaleY: -1 }], transformOrigin: '50% 0%' }]}>
      {theme.dark || rises ? null : <Animated.View style={[styles.shadow, shadow]} />}
      <Animated.View style={whole}>
        <Svg width={width} height={HEIGHT}>
          <Line animatedProps={rest} fill={tone} stroke={rim} strokeWidth={0.75} />
          <Line animatedProps={body} fill={tone} stroke={rim} strokeWidth={0.75} />
          <Line animatedProps={bow} fill="none" stroke={shade(tone, isDark(tone) ? 0.42 : 0.5)} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const Line = Animated.createAnimatedComponent(Path);

/** Tall enough for the longest neck and for the ball to be kicked down after it. */
const HEIGHT = 400;
/** The ball gives and recovers twice in this time. */
const TURN = 3000;
/** 22 points from the middle of the gap to the row take this long at the weight the ball seems to have. */
const FALL = 130;
/** Over water it waits this much higher, clear of the waves behind. */
const HOVER = 14;
/** The broken ends are drawn in fast, and the one on the edge rings once. */
const RECOIL = spring(0.3, 0.5);
/** A small liquid ball: quick, and slow to come to rest. */
const WOBBLE = spring(0.34, 0.17);
/** Aimed far past the sides of the screen, so that it leaves it with speed. */
const SPREAD = spring(1.5, 1);

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, top: 0, height: HEIGHT, pointerEvents: 'none' },
  shadow: { position: 'absolute', width: BALL * 2, height: BALL * 2, borderRadius: BALL, boxShadow: shadows.resting },
});
