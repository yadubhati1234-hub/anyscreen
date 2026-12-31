import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { clamp, heardAs, Icon, type IconName, isDark, ltr, readableOn, spring, springs, tabular, toValue, type, useHover, useNotches, useTheme, useTilt } from '../../foundation';
import { levelled, stretchAt, tiltAt } from './liquid';

export type FaderProps = {
  value: number;
  /** Called for every step it passes while a finger or a throw moves it. */
  onChange: (value: number) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (value: number) => void;
  min?: number;
  max?: number;
  /** Give it only when the steps matter: each one then ticks. Without it, it moves in hundredths and is silent. */
  step?: number;
  orientation?: 'vertical' | 'horizontal';
  /** What it is filled with, as a hex value. The theme's colour unless you say. */
  color?: string;
  icon?: IconName;
  /** How a value is written and read out. A percentage of the way from `min` to `max` unless you say. */
  format?: (value: number) => string;
  /** Read out by VoiceOver and TalkBack, for example "Kitchen light". */
  label: string;
  /**
   * What is printed on it, instead of the icon and the number. It is drawn twice, once in each colour, so use the
   * colour it is given.
   */
  children?: (color: string, value: number) => ReactNode;
  /** How far your `children` reach up from the empty end, in points. The short bar on the surface fades there. */
  printed?: number;
  radius?: number;
  haptics?: boolean;
  /** Give it a size here. It fills what it gets. */
  style?: StyleProp<ViewStyle>;
};

/** A block of colour that is pushed up and down from anywhere on it. */
export function Fader({
  value,
  onChange,
  onSettle,
  min = 0,
  max = 1,
  step,
  orientation = 'vertical',
  color,
  icon,
  format = (v) => `${Math.round(((v - min) / (max - min)) * 100)}%`,
  label,
  children,
  printed = 0,
  radius = 24,
  haptics = true,
  style,
}: FaderProps) {
  const theme = useTheme();
  const tilt = useTilt();
  const upright = orientation === 'vertical';
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const long = upright ? height : width;
  const wide = upright ? width : height;

  const by = step ?? (max - min) / 100;
  const { position, count, index, grab, drag, release, go, adjustable } = useNotches(
    { value, onChange, onSettle, min, max, step: by, haptics: haptics && step !== undefined },
    { give: ((max - min) / by) * 0.14, carry: 0.16 },
  );
  const now = toValue(index, min, by);

  const level = useDerivedValue(() => (count ? position.value / count : 0));
  /** The liquid runs after the level on a loose spring. How far it is behind is what tilts it, and what makes it swing. */
  const wake = useSharedValue(count ? index / count : 0);
  useAnimatedReaction(
    () => level.value,
    (l) => {
      wake.value = withSpring(l, SWING);
    },
  );
  const phone = useSharedValue(0);
  useAnimatedReaction(
    () => tilt.x.value,
    (x) => {
      phone.value = withSpring(x, springs.sheet);
    },
  );
  /** Where the finger is across the block, -1 to 1. */
  const side = useSharedValue(0);
  const last = useSharedValue(0);

  // A slim one is thinner than a fingertip.
  const beside = Math.max(0, (44 - wide) / 2);
  const pan = usePanGesture({
    hitSlop: upright ? { horizontal: beside } : { vertical: beside },
    activeOffsetX: upright ? undefined : [-3, 3],
    activeOffsetY: upright ? [-3, 3] : undefined,
    failOffsetX: upright ? [-16, 16] : undefined,
    failOffsetY: upright ? undefined : [-16, 16],
    onBegin: (e) => {
      grab();
      side.value = withSpring(clamp(((upright ? e.x : e.y) / wide) * 2 - 1, -1, 1), springs.track);
    },
    onActivate: (e) => {
      last.value = upright ? e.translationY : e.translationX;
    },
    onUpdate: (e) => {
      const at = upright ? e.translationY : e.translationX;
      drag(((upright ? last.value - at : at - last.value) / long) * count);
      last.value = at;
    },
    onDeactivate: (e) => release(e.canceled ? 0 : ((upright ? -e.velocityY : e.velocityX) / long) * count),
    onFinalize: () => release(0),
  });

  const tap = useTapGesture({
    maxDistance: 8,
    onActivate: (e) => go((upright ? 1 - e.y / long : e.x / long) * count),
  });
  const hands = useExclusiveGestures(pan, tap);
  const { over, hover } = useHover();
  // Its own print has the icon at one end and the number at the other.
  const pad = upright ? Math.min(20, wide * 0.14) : 22;
  const near = children ? printed : icon ? pad + 26 : 0;
  const far = children ? 0 : pad + (upright ? 32 : 64);
  const grip = useAnimatedStyle(() => {
    // From the middle of the bar to the two ends. It never crosses what is printed there.
    const left = clamp(level.value, 0, 1) * long - 11;
    const free = clamp((left - near - 4) / 12, 0, 1) * (far ? Math.max(clamp((long - left - far) / 12, 0, 1), clamp((pad - 5 - (long - left)) / 4, 0, 1)) : 1);
    return { opacity: (0.32 + 0.3 * over.value) * free, transform: upright ? [{ scaleX: 1 + 0.22 * over.value }] : [{ scaleY: 1 + 0.22 * over.value }] };
  }, [upright, long, near, far, pad]);

  const block = useAnimatedStyle(() => {
    const s = stretchAt(level.value);
    const shift = ((s.long - 1) * long) / 2;
    return {
      transform: upright
        ? [{ translateY: s.up ? -shift : shift }, { scaleY: s.long }, { scaleX: s.wide }]
        : [{ translateX: s.up ? shift : -shift }, { scaleX: s.long }, { scaleY: s.wide }],
    };
  });

  /** How far the surface is from the far end, and its tilt. */
  const surface = useDerivedValue(() => {
    const full = clamp(level.value, 0, 1);
    const lean = levelled(tiltAt(level.value - wake.value, side.value, phone.value), full, long, wide);
    return { gone: (1 - full) * long, lean: `${lean}deg`, back: `${-lean}deg` };
  });
  const liquid = useAnimatedStyle(() => {
    const { gone, lean } = surface.value;
    return { transform: [upright ? { translateY: gone } : { translateX: -gone }, { rotate: lean }] };
  });
  // Undoes the movement of the liquid, so that what is printed on the block stays where it is.
  const against = useAnimatedStyle(() => {
    const { gone, back } = surface.value;
    return { transform: [{ rotate: back }, upright ? { translateY: -gone } : { translateX: gone }] };
  });

  const face = (tone: string) =>
    children ? (
      children(tone, now)
    ) : (
      <View style={[StyleSheet.absoluteFill, upright ? [styles.faceUp, { padding: Math.min(20, wide * 0.14) }] : styles.faceAcross]}>
        {icon ? <Icon name={icon} size={26} color={tone} /> : null}
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.heading, tabular, { color: tone }, upright && { fontSize: Math.min(22, wide * 0.24) }]}>
          {format(now)}
        </Text>
      </View>
    );

  // The liquid is larger than the block all round, so that no corner of it shows when it tilts.
  const pool = upright
    ? { left: -wide, right: -wide, top: 0, height: long + SPARE, transformOrigin: '50% 0%' }
    : { top: -wide, bottom: -wide, right: 0, width: long + SPARE, transformOrigin: '100% 50%' };
  const still = upright ? { left: wide, top: 0, width, height } : { top: wide, right: 0, width, height };
  // On a black page black can't fill anything, so there it is white.
  const pale = theme.dark && isDark(theme.gloss);
  const filling = color ?? (pale ? theme.slab : theme.gloss);
  const onFill = color ? readableOn(color) : pale ? theme.onSlab : theme.onGloss;

  return (
    <GestureDetector gesture={hands}>
      <View
        {...hover}
        {...adjustable}
        accessibilityLabel={label}
        {...heardAs({ text: format(now) })}
        onAccessibilityAction={(e) => {
          // A tenth at a time: a hundred double taps from one end to the other would be no use to anybody.
          const jump = step ?? (max - min) / 10;
          const next = clamp(toValue(index, min, by) + (e.nativeEvent.actionName === 'increment' ? jump : -jump), min, max);
          onChange(next);
          onSettle?.(next);
        }}
        onLayout={(e) => setBox(e.nativeEvent.layout)}
        style={[ltr, style]}
      >
        <Animated.View style={[styles.block, { borderRadius: radius, backgroundColor: theme.well }, block]}>
          {face(theme.ink)}
          {long ? (
            <Animated.View aria-hidden style={[styles.pool, pool, liquid]}>
              <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: pool.transformOrigin }, against]}>
                <View style={[styles.pool, still, { backgroundColor: filling }]}>{face(onFill)}</View>
              </Animated.View>
              {wide > 36 ? <Animated.View style={[styles.grip, upright ? styles.gripUp : styles.gripAcross, { backgroundColor: onFill }, grip]} /> : null}
            </Animated.View>
          ) : null}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** Loose enough to swing twice after a sudden stop, and slow enough to be seen. */
const SWING = spring(0.52, 0.26);
/** How much longer than the block the liquid is. */
const SPARE = 160;

const styles = StyleSheet.create({
  block: { userSelect: 'none', cursor: 'pointer', flex: 1, overflow: 'hidden', borderCurve: 'continuous' },
  pool: { position: 'absolute', overflow: 'hidden', pointerEvents: 'none' },
  // What shows where to take hold of it. It lies on the liquid, so it tilts along.
  grip: { position: 'absolute', borderRadius: 2 },
  gripUp: { top: 9, alignSelf: 'center', width: 26, height: 4 },
  gripAcross: { right: 9, top: '50%', marginTop: -13, width: 4, height: 26 },
  faceUp: { justifyContent: 'space-between', flexDirection: 'column-reverse' },
  faceAcross: { justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row', paddingHorizontal: 22 },
});
