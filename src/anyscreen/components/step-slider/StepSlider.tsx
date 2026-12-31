import { type ReactNode, useState } from 'react';
import { type StyleProp, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, heardAs, isDark, ltr, mix, mouse, play, springs, unresist, useNotches, useTheme } from '../../foundation';
import { aside, drawnIn, letOut, pointAt, spread, stopAt, wordAt } from './stops';

export type StepOption<T extends string = string> = { key: T; label: string };

export type StepSliderProps<T extends string = string> = {
  /** From least to most. Three to six, a word or two each. */
  options: readonly StepOption<T>[];
  /** The `key` of the chosen one. */
  value: T;
  /** Called for every stop the block passes. */
  onChange: (key: T) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (key: T) => void;
  /** What is chosen, for example "Paper size". Read out by VoiceOver and TalkBack. */
  label: string;
  /** Size of the letters. The block is made to fit them. */
  size?: number;
  /** Your own drawing under a stop, in the colour it is given, instead of the dot. */
  renderMark?: (option: StepOption<T>, color: string) => ReactNode;
  /** Set to where the block is on every frame, in stops: 1.5 is halfway from the second to the third. For a drawing that moves along. */
  position?: SharedValue<number>;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A few named stops on a track, and a solid block that slides from one to the next. Words step aside for it. */
export function StepSlider<T extends string>({
  options,
  value,
  onChange,
  onSettle,
  label,
  size = 17,
  renderMark,
  position: out,
  haptics = true,
  style,
}: StepSliderProps<T>) {
  const theme = useTheme();
  const last = options.length - 1;
  const { position, index, grab, drag, release, adjustable } = useNotches(
    {
      value: Math.max(0, options.findIndex((o) => o.key === value)),
      onChange: (i) => onChange(options[i].key),
      onSettle: (i) => onSettle?.(options[i].key),
      min: 0,
      max: last,
      majorEvery: 1,
      haptics,
    },
    { give: GIVE, carry: 0.16 },
  );
  useAnimatedReaction(
    () => position.value,
    (at) => {
      if (out) out.value = at;
    },
    [out],
  );

  const [width, setWidth] = useState(0);
  const [letters, setLetters] = useState<Record<string, number>>({});
  const ready = width > 0 && options.every((o) => letters[o.label]);
  /** The space left and right of a word in its block, less when the words are long. */
  const space = clamp((width - options.reduce((sum, o) => sum + (letters[o.label] ?? 0), 0)) / options.length, size * 0.9, size * 1.7);
  /** How wide the block is at each stop, and where the middle of each stop is. */
  const rooms = options.map((o) => Math.round((letters[o.label] ?? 0) + space));
  const middles = spread(rooms, width);
  const places = [...rooms, ...middles].join();
  // As high as a line of the words, which grows when the phone is set to larger text.
  const zoom = Math.min(LARGEST, useWindowDimensions().fontScale);
  const tall = Math.round(size * zoom * 1.3 + 22);

  const block = useDerivedValue(() => {
    const at = clamp(position.value, 0, last);
    const before = Math.floor(at);
    const wide = mix(rooms[before], rooms[Math.min(last, before + 1)], at - before);
    const middle = pointAt(position.value, middles);
    return { left: middle - wide / 2, wide, over: middle - pointAt(at, middles) };
  }, [places, last]);
  const held = useSharedValue(0);

  /** Where the finger would have to be, in points, and where that puts the block, in stops. */
  const finger = useSharedValue(0);
  const shown = useSharedValue(0);
  const moved = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: mouse ? [-2, 2] : [-4, 4],
    failOffsetY: [-12, 12],
    // Lets a browser scroll the page from here.
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    onBegin: () => {
      grab();
      const inside = clamp(position.value, 0, last);
      shown.value = inside + unresist(position.value - inside, GIVE);
      finger.value = pointAt(letOut(shown.value), middles);
      // Not at once: the finger may only be on its way to scroll the page.
      held.value = withDelay(70, withSpring(1, springs.snap));
    },
    onActivate: (e) => {
      moved.value = e.translationX;
      held.value = withSpring(1, springs.snap);
    },
    onUpdate: (e) => {
      finger.value += e.translationX - moved.value;
      moved.value = e.translationX;
      const to = drawnIn(stopAt(finger.value, middles));
      drag(to - shown.value);
      shown.value = to;
    },
    onDeactivate: (e) => {
      release(e.canceled ? 0 : (e.velocityX * last) / Math.max(1, middles[last] - middles[0]));
      if (haptics) buzz('land');
    },
    onFinalize: () => {
      release(0);
      held.value = withSpring(0, springs.settle);
    },
  });
  const choose = (i: number) => {
    if (i === index) return;
    if (haptics) play('notch');
    onChange(options[i].key);
    onSettle?.(options[i].key);
  };
  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error As above.
    touchAction: 'pan-y',
    onActivate: (e) => scheduleOnRN(choose, wordAt(e.x, middles, rooms)),
  });
  const hands = useExclusiveGestures(pan, tap);

  // The block is a window. What is seen through it stands still, also when the block is lifted off the line.
  const glass = useAnimatedStyle(() => ({ width: block.value.wide, transform: [{ translateX: block.value.left }, { translateY: -LIFT * held.value }] }));
  const seen = useAnimatedStyle(() => ({ transform: [{ translateX: -block.value.left }, { translateY: LIFT * held.value }] }));

  // On a black page black can't be seen, so there it is white.
  const plain = theme.dark && isDark(theme.gloss);
  const [solid, on] = plain ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const words = (color: string, measure: boolean) =>
    options.map((o, i) => (
      <Word
        key={o.key}
        i={i}
        half={(letters[o.label] ?? 0) / 2}
        middles={middles}
        most={Math.min(15, space / 2)}
        block={block}
        onWidth={measure ? (wide) => setLetters((all) => (all[o.label] === wide ? all : { ...all, [o.label]: wide })) : undefined}
      >
        <Text numberOfLines={1} maxFontSizeMultiplier={LARGEST} style={[styles.word, { color, fontSize: size, lineHeight: tall / zoom }]}>
          {o.label}
        </Text>
      </Word>
    ));

  return (
    <GestureDetector gesture={hands}>
      <View
        {...adjustable}
        accessibilityLabel={label}
        {...heardAs({ text: options[Math.min(index, last)].label })}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.root, ltr, style, { opacity: ready ? 1 : 0 }]}
      >
        <View style={{ height: tall }}>
          <View style={[styles.track, { borderRadius: (tall + 2 * RIM) / 3, backgroundColor: theme.well }]} />
          {words(theme.quiet, true)}
          <Animated.View aria-hidden style={[styles.block, { height: tall, borderRadius: tall / 3, backgroundColor: solid }, glass]}>
            <Animated.View style={[{ width, height: tall }, seen]}>{words(on, false)}</Animated.View>
          </Animated.View>
        </View>
        <View style={styles.marks}>
          {options.map((o, i) => (
            <Mark key={o.key} i={i} position={position} left={middles[i]} stretch={!renderMark}>
              {renderMark ? renderMark(o, theme.ink) : <View style={[styles.mark, { backgroundColor: theme.ink }]} />}
            </Mark>
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

type WordProps = {
  i: number;
  /** Half as wide as the word itself. */
  half: number;
  middles: number[];
  /** The furthest it steps aside, in points. */
  most: number;
  /** `over` is how far the block is pulled past the first or the last stop. */
  block: SharedValue<{ left: number; wide: number; over: number }>;
  onWidth?: (width: number) => void;
  children: ReactNode;
};

function Word({ i, half, middles, most, block, onWidth, children }: WordProps) {
  const place = useAnimatedStyle(() => {
    const { left, wide, over } = block.value;
    const last = middles.length - 1;
    // Past the last stop there is no other word to go to, so the block takes this one along.
    const home = middles[i] + ((i === 0 && over < 0) || (i === last && over > 0) ? over : 0);
    const away = home - left - wide / 2;
    const from = middles[clamp(i - Math.sign(away), 0, last)];
    return { transform: [{ translateX: home - half + aside(away, wide / 2, Math.abs(middles[i] - from), most) }] };
  }, [i, half, middles.join(), most]);
  return (
    <Animated.View onLayout={onWidth && ((e) => onWidth(e.nativeEvent.layout.width))} style={[styles.place, place]}>
      {children}
    </Animated.View>
  );
}

type MarkProps = { i: number; position: SharedValue<number>; left: number; stretch: boolean; children: ReactNode };

/** What is under a stop is faint until the block comes. A dot also grows. */
function Mark({ i, position, left, stretch, children }: MarkProps) {
  const near = useAnimatedStyle(() => {
    const at = clamp(1 - Math.abs(position.value - i) * 1.6, 0, 1);
    return { opacity: mix(0.3, 1, at), transform: [{ scale: stretch ? mix(0.7, 1, at) : 1 }] };
  }, [i, stretch]);
  return <Animated.View style={[styles.stop, { left }, near]}>{children}</Animated.View>;
}

/** How far it can be pulled past the last stop, in stops. */
const GIVE = 0.22;
/** How far the block is lifted while it is held. */
const LIFT = 2;
/** What is seen of the track around the block. */
const RIM = 4;
/** How much larger the words get at most, when the phone is set to larger text. */
const LARGEST = 1.4;

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', userSelect: 'none' },
  place: { position: 'absolute', left: 0, top: 0 },
  word: { fontWeight: '600', letterSpacing: -0.4, includeFontPadding: false },
  block: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', borderCurve: 'continuous' },
  track: { position: 'absolute', left: -RIM, right: -RIM, top: -RIM, bottom: -RIM, borderCurve: 'continuous' },
  marks: { flexDirection: 'row', minHeight: 6, marginTop: RIM + 8 },
  // No width of its own, so that whatever stands in it has its middle on the stop.
  stop: { width: 0, alignItems: 'center', transformOrigin: '50% 0%' },
  mark: { width: 5, height: 5, borderRadius: 2.5 },
});
