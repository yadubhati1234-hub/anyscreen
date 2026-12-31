import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { play, Press, Roll, spring, springs, type, useTheme } from '../../foundation';

const HEART = 'M12 21.9 3.3 13A5.8 5.8 0 0 1 11.7 5l.3.3.3-.3a5.8 5.8 0 0 1 8.4 8z';
const LINE = 'M12 20.5 4 12.3A4.8 4.8 0 0 1 11 5.7l1 1 1-1a4.8 4.8 0 0 1 7 6.6z';

export type LikeButtonProps = {
  liked: boolean;
  onChange: (liked: boolean) => void;
  /** How many like it, yourself included. Leave it out for a heart alone. */
  count?: number;
  /** Writes the number: 1204 as "1,204" unless you say. */
  format?: (count: number) => string;
  size?: number;
  color?: string;
  /** What it likes, for screen readers: "Like Room with one chair". */
  label: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const plain = (n: number) => n.toLocaleString('en');

/** A heart that fills from its middle and gives a beat, with the number of likes beside it. */
export function LikeButton({ liked, onChange, count, format = plain, size = 28, color, label, haptics = true, style }: LikeButtonProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const ink = color ?? theme.ink;
  const full = color ?? theme.bad;

  const fill = useSharedValue(liked ? 1 : 0);
  const beat = useSharedValue(1);
  const burst = useSharedValue(1);
  const before = useRef(liked);
  useEffect(() => {
    if (before.current === liked) return;
    before.current = liked;
    fill.value = liked ? withSpring(1, springs.snap) : withTiming(0, { duration: 160, easing: Easing.in(Easing.quad) });
    if (still) return;
    if (liked) {
      // Drawn in first, as a heart is before it beats.
      beat.value = withSequence(withTiming(0.72, { duration: 90, easing: Easing.out(Easing.quad) }), withSpring(1, BEAT));
      burst.value = 0;
      burst.value = withDelay(70, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
    } else beat.value = withSequence(withTiming(0.9, { duration: 80 }), withSpring(1, springs.settle));
  }, [liked, still, fill, beat, burst]);

  const heart = useAnimatedStyle(() => ({ transform: [{ scale: beat.value }] }));
  const inside = useAnimatedStyle(() => ({ opacity: Math.min(1, fill.value * 5), transform: [{ scale: Math.max(0.01, fill.value) }] }));
  const empty = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, fill.value * 2 - 1)) }));

  return (
    <Press
      accessibilityLabel={count === undefined ? label : `${label}, ${format(count)}`}
      aria-pressed={liked}
      hitSlop={Math.max(8, (44 - size) / 2)}
      onPress={() => {
        if (haptics) play(liked ? 'tick' : 'confirm');
        onChange(!liked);
      }}
      style={[styles.row, { gap: size * 0.32 }, style]}
    >
      <View style={{ width: size, height: size }}>
        <Rays size={size} burst={burst} color={full} />
        <Animated.View style={[StyleSheet.absoluteFill, heart]}>
          <Animated.View style={[StyleSheet.absoluteFill, empty]}>
            <Shape d={LINE} size={size} stroke={ink} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, inside]}>
            <Shape d={HEART} size={size} fill={full} />
          </Animated.View>
        </Animated.View>
      </View>
      {count === undefined ? null : (
        <View style={{ width: format(count).length * size * 0.42 + 4 }}>
          <Roll text={format(count)} value={count} size={size * 0.64} color={ink} weight={type.label.fontWeight} />
        </View>
      )}
    </Press>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Seven short strokes that leave the heart and are gone. Their tails catch up with their heads. */
function Rays({ size, burst, color }: { size: number; burst: { value: number }; color: string }) {
  const path = useAnimatedProps(() => {
    const t = burst.value;
    if (t >= 1 || t <= 0) return { d: 'M0 0' };
    const [head, tail] = [13 + 6 * t, 13 + 6 * t * t * t];
    let d = '';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
      const [x, y] = [Math.cos(a), Math.sin(a)];
      d += `M${24 + x * tail} ${24 + y * tail}L${24 + x * head} ${24 + y * head}`;
    }
    return { d };
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -size / 2, top: -size / 2 }}>
      <Svg width={size * 2} height={size * 2} viewBox="0 0 48 48">
        <AnimatedPath animatedProps={path} stroke={color} strokeWidth={2} />
      </Svg>
    </View>
  );
}

function Shape({ d, size, fill = 'none', stroke }: { d: string; size: number; fill?: string; stroke?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill={fill} stroke={stroke} strokeWidth={stroke ? (size > 40 ? 1.7 : 2) : 0} />
    </Svg>
  );
}

export type LikeAreaProps = {
  /** Runs when it is tapped twice. A second time it only shows the heart again. */
  onLike: () => void;
  children: ReactNode;
  /** Size of the heart under the finger. */
  size?: number;
  color?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Around a photo or a post: two taps put a heart where the finger was, and it floats off. */
export function LikeArea({ onLike, children, size = 104, color = '#ffffff', haptics = true, style }: LikeAreaProps) {
  const [spot, setSpot] = useState({ x: 0, y: 0, lean: 0 });
  const here = useSharedValue(0);
  const away = useSharedValue(0);
  const like = (x: number, y: number) => {
    setSpot(({ lean }) => ({ x, y, lean: lean > 0 ? -9 : 9 }));
    if (haptics) play('confirm');
    here.value = 0;
    away.value = 0;
    here.value = withSpring(1, BEAT);
    away.value = withDelay(520, withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) }));
    onLike();
  };
  const twice = useTapGesture({
    numberOfTaps: 2,
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: (e) => scheduleOnRN(like, e.x, e.y),
  });
  const float = useAnimatedStyle(() => ({
    opacity: Math.min(1, here.value * 3) * (1 - away.value),
    transform: [{ translateY: -46 * away.value }, { rotate: `${spot.lean * (1 - away.value)}deg` }, { scale: Math.max(0.01, here.value) * (1 - 0.15 * away.value) }],
  }));
  return (
    <GestureDetector gesture={twice}>
      <View style={style}>
        {children}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: spot.x - size / 2, top: spot.y - size * 0.62 }, float]}>
          <Shape d={HEART} size={size} fill={color} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** Goes past its size once and is quiet after that. */
const BEAT = spring(0.4, 0.45);

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' } });
