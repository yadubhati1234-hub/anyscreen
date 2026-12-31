import { useLayoutEffect, useRef, useState } from 'react';
import { I18nManager, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, ltr, mix, rubber, springs, type, useTheme } from '../../foundation';
import { Option } from './Option';
import { GAP, landing, optionAt, thumbAt } from './thumb';

export type Segment<K extends string = string> = K | { key: K; label: string };

export type SegmentedControlProps<K extends string = string> = {
  /** Two to five, one or two short words each. */
  options: readonly Segment<K>[];
  value: K;
  /** Called when the thumb reaches another option, also while it is still being dragged. */
  onChange: (value: K) => void;
  /** What is being chosen, for example "Timetable for". Read out by VoiceOver and TalkBack. */
  label: string;
  /** 48 or 36 points high. */
  size?: 'm' | 's';
  /** Gives longer words more room. Otherwise every option is as wide as the next. */
  fit?: boolean;
  /** Follows the thumb, counted in options: 1.5 is halfway between the second and the third. Move the page with it. */
  position?: SharedValue<number>;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A few choices on one track, with a raised thumb that is tapped across or dragged. */
export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  label,
  size = 'm',
  fit = false,
  position,
  haptics = true,
  style,
}: SegmentedControlProps<K>) {
  const theme = useTheme();
  const items = options.map((o) => (typeof o === 'string' ? { key: o, label: o } : o));
  const last = items.length - 1;
  const chosen = Math.max(0, items.findIndex((o) => o.key === value));

  const [boxes, setBoxes] = useState<Record<number, { x: number; width: number }>>({});
  const ready = items.every((_, i) => boxes[i]);
  const steps = items.map((_, i) => i);
  const widths = steps.map((i) => boxes[i]?.width ?? 0);
  const middles = steps.map((i) => (boxes[i]?.x ?? i) + widths[i] / 2);
  const fromLeft = I18nManager.isRTL ? [...steps].reverse() : steps;
  const track = widths.reduce((sum, w) => sum + w, 2 * GAP);

  /** Where the thumb is, counted in options, so that it stays right when the track changes size. */
  const place = useSharedValue(chosen);
  /** Runs after it. How far it is behind says how fast the thumb is going. */
  const tail = useSharedValue(chosen);
  const target = useSharedValue(chosen);
  const held = useSharedValue(false);
  /** From picking it up until something else moves it, so that a throw still ticks as it passes. */
  const byHand = useSharedValue(false);
  /** 1 while the thumb is in the hand. It then stands over the rim of the track. */
  const lift = useSharedValue(0);
  const pressed = useSharedValue(-1);
  const finger = useSharedValue(0);
  /** From the finger to the middle of the thumb. */
  const grip = useSharedValue(0);
  const touch = useSharedValue({ x: 0, y: 0, grip: 0, dragged: false });

  const sent = useRef(chosen);
  const choose = (i: number) => {
    if (i === sent.current) return;
    sent.current = i;
    onChange(items[i].key);
  };
  useLayoutEffect(() => {
    if (chosen === sent.current) return;
    sent.current = chosen;
    byHand.value = false;
    target.value = chosen;
    place.value = withSpring(chosen, springs.snap);
  }, [chosen, byHand, place, target]);

  const middleAt = (at: number) => {
    'worklet';
    return interpolate(at, steps, middles);
  };
  const follow = () => {
    'worklet';
    const x = rubber(finger.value + grip.value, middles[fromLeft[0]], middles[fromLeft[last]], GIVE);
    place.value = interpolate(x, fromLeft.map((i) => middles[i]), fromLeft);
  };
  const send = (to: number, speed = 0) => {
    'worklet';
    const i = clamp(Math.floor(place.value), 0, last - 1);
    const velocity = speed / (middles[i + 1] - middles[i]);
    target.value = to;
    place.value = withSpring(to, speed ? { ...springs.settle, velocity } : springs.snap);
    scheduleOnRN(choose, to);
  };

  useAnimatedReaction(
    () => grip.value,
    () => {
      if (held.value) follow();
    },
  );
  useAnimatedReaction(
    () => clamp(Math.round(place.value), 0, last),
    (now, before) => {
      if (before === null || now === before || !byHand.value) return;
      if (haptics) buzz('tick');
      if (held.value) scheduleOnRN(choose, now);
    },
  );
  useAnimatedReaction(
    () => place.value,
    (now) => {
      tail.value = withSpring(now, springs.track);
      if (position) position.value = now;
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      const off = middleAt(place.value) - e.x;
      const onThumb = Math.abs(off) < interpolate(place.value, steps, widths, 'clamp') / 2;
      if (onThumb) {
        cancelAnimation(place);
        lift.value = withSpring(1, springs.snap);
      } else {
        // The word gives way under the finger, and the thumb already leans over to it.
        const to = optionAt(e.x, middles, widths);
        pressed.value = to;
        byHand.value = false;
        place.value = withSpring(target.value + clamp(to - target.value, -1, 1) * LEAN, springs.snap);
      }
      touch.value = { x: e.x, y: e.y, grip: onThumb ? off : 0, dragged: false };
    },
    onActivate: (e) => {
      cancelAnimation(place);
      finger.value = e.x;
      grip.value = middleAt(place.value) - e.x;
      held.value = true;
      pressed.value = -1;
      lift.value = withSpring(1, springs.snap);
      byHand.value = true;
      // Taken by the thumb, it is held where it was touched. From anywhere else, it comes under the finger.
      grip.value = withSpring(touch.value.grip, springs.track);
      touch.value = { ...touch.value, dragged: true };
    },
    onUpdate: (e) => {
      finger.value = e.x;
      follow();
    },
    onDeactivate: (e) => {
      const speed = e.canceled ? 0 : e.velocityX;
      held.value = false;
      send(landing(middleAt(place.value), speed, middles), speed);
    },
    onFinalize: (e) => {
      const { x, y, dragged } = touch.value;
      pressed.value = -1;
      lift.value = withSpring(0, springs.settle);
      if (dragged) return;
      byHand.value = false;
      send(Math.hypot(e.x - x, e.y - y) < 8 ? optionAt(x, middles, widths) : target.value);
    },
  });

  const box = useDerivedValue(() => {
    const width = interpolate(place.value, steps, widths, 'clamp');
    return thumbAt(interpolate(place.value, steps, middles), width, place.value - tail.value, track);
  });
  const { height, radius, text } = SIZES[size];
  /** What it gains on every side in the hand. What speed adds to its length it loses in height. */
  const grown = useDerivedValue(() => {
    const thin = Math.min(Math.abs(place.value - tail.value) * 8, 2.5);
    return { side: OVER * lift.value, top: mix(GAP, -OVER, lift.value) + thin * (1 - lift.value) };
  });
  const thumb = useAnimatedStyle(() => ({
    top: grown.value.top,
    height: height - 2 * grown.value.top,
    width: box.value.width + 2 * grown.value.side,
    borderRadius: radius - grown.value.top,
    transform: [{ translateX: box.value.left - grown.value.side }],
  }));
  const clip = useAnimatedStyle(() => ({ borderRadius: radius - grown.value.top }));
  const against = useAnimatedStyle(() => ({ top: -grown.value.top, transform: [{ translateX: grown.value.side - box.value.left }] }));
  const shade = useAnimatedStyle(() => ({ opacity: lift.value, borderRadius: radius - grown.value.top }));

  // When there isn't enough room, only the longest word gives way, so the short ones stay whole.
  const longest = Math.max(...items.map((o) => o.label.length));
  const room = (label: string) => [
    styles.option,
    fit ? { flexGrow: 1, flexShrink: label.length === longest ? 1 : 0, paddingHorizontal: 12 } : styles.equal,
  ];
  const word = (label: string, color: string) => (
    <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[text, { color }]}>
      {label}
    </Text>
  );

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        hitSlop={size === 's' ? 4 : 0}
        style={[styles.track, styles.row, { height, borderRadius: radius, backgroundColor: theme.well }, style]}
      >
        {items.map((item, i) => (
          <Option
            key={item.key}
            i={i}
            pressed={pressed}
            chosen={i === chosen}
            radius={radius - GAP}
            accessible
            accessibilityRole="radio"
            accessibilityLabel={item.label}
            aria-checked={i === chosen}
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => onChange(item.key)}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              setBoxes((all) => ({ ...all, [i]: { x, width } }));
            }}
            style={room(item.label)}
          >
            {word(item.label, theme.quiet)}
          </Option>
        ))}
        {ready ? (
          <Animated.View aria-hidden style={[styles.thumb, thumb]}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.lifted, shade]} />
            <Animated.View style={[styles.clip, { backgroundColor: theme.dark ? theme.slab : theme.raised }, clip]}>
              {/* The same words, stronger, moved against the thumb so that they stay on top of the first. */}
              <Animated.View style={[styles.inside, styles.row, { width: track, height }, against]}>
                {items.map((item) => (
                  <View key={item.key} style={room(item.label)}>
                    {word(item.label, theme.dark ? theme.onSlab : theme.ink)}
                  </View>
                ))}
              </Animated.View>
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** How far past an end it can be pulled. */
const GIVE = 14;
/** How far it stands over the rim of the track in the hand. */
const OVER = 3;
/** How far it leans over to an option that is pressed, as a share of the way. */
const LEAN = 0.07;

const SIZES = {
  m: { height: 48, radius: 14, text: type.smallLabel },
  s: { height: 36, radius: 11, text: { ...type.caption, fontWeight: '600' } },
} as const;

const styles = StyleSheet.create({
  track: { ...ltr, borderCurve: 'continuous', userSelect: 'none', cursor: 'pointer' },
  row: { flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row', paddingHorizontal: GAP },
  option: { alignItems: 'center', justifyContent: 'center' },
  equal: { flex: 1, paddingHorizontal: 6 },
  thumb: {
    position: 'absolute',
    left: 0,
    borderCurve: 'continuous',
    pointerEvents: 'none',
    boxShadow: '0px 0px 0px 0.5px rgba(0,0,0,0.04), 0px 1px 2px rgba(0,0,0,0.08), 0px 3px 8px rgba(0,0,0,0.1)',
  },
  clip: { flex: 1, overflow: 'hidden', borderCurve: 'continuous' },
  lifted: { borderCurve: 'continuous', boxShadow: '0px 2px 5px rgba(0,0,0,0.1), 0px 8px 20px rgba(0,0,0,0.16)' },
  inside: { position: 'absolute', left: 0 },
});
