import { type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type GestureResponderEvent, type HostInstance, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { alpha, clamp, fling, Icon, type IconName, play, spring, springs, type, useHover, useTheme } from '../../foundation';
import { drum, lapOf } from './rim';
import { type ButtonKind, Surface, Underline } from './Surface';
import { type Outcome, useOutcome } from './useOutcome';

/** One of our icons by name, or your own drawing. */
export type ButtonIcon = IconName | ((mark: { size: number; color: string }) => ReactNode);

export type ButtonProps = {
  /** What it does, in a word or three. */
  label: string;
  /**
   * Return a promise and the button does the rest: it waits, then shows a tick, or shakes its head if the promise
   * fails or gives `false`. An error still reaches your error reporting.
   */
  onPress?: () => unknown;
  /** `main` for the one thing the screen is for, `quiet` for what stands beside it, `bare` for a way out. */
  kind?: ButtonKind;
  size?: 'large' | 'small';
  icon?: ButtonIcon;
  iconAfter?: ButtonIcon;
  /** Only the icon, in a circle. The label is still read out. */
  round?: boolean;
  /** As wide as what it's in, instead of as wide as its words. */
  wide?: boolean;
  /** If you keep track of the wait yourself, instead of returning a promise. */
  busy?: boolean;
  /** Set it once it has worked. The tick shows for a second, then the label comes back. */
  done?: boolean;
  disabled?: boolean;
  haptics?: boolean;
  /** Read out when a wait is over. */
  words?: { done: string; refused: string };
  /** For measuring it, for example to let a `Dialog` grow out of it. */
  ref?: Ref<HostInstance>;
  /** Where it goes, and how wide it is. */
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { done: 'Done', refused: "That didn't work" };

/** A button that leans under the finger, and carries a wait on its own rim. It never changes size on the way. */
export function Button({
  label,
  onPress,
  kind = 'main',
  size = 'large',
  icon,
  iconAfter,
  round = false,
  wide = false,
  busy = false,
  done = false,
  disabled = false,
  haptics = true,
  words = ENGLISH,
  ref,
  style,
}: ButtonProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { over, hover } = useHover();
  const { height: least, radius: corner, room, gap, mark: drawing, text } = SIZES[size];
  const [box, setBox] = useState<{ width: number; height: number }>({ width: 0, height: least });
  const rim = { ...box, radius: round ? box.height / 2 : corner };

  /** 0 to 1, how far the finger has it pressed in, and where: -1 to 1 from the middle, on both axes. */
  const down = useSharedValue(0);
  const atX = useSharedValue(0);
  const atY = useSharedValue(0);
  const head = useSharedValue(0);
  const away = useSharedValue(0);
  const lap = useSharedValue(0);
  const turn = useSharedValue(0);
  const drawn = useSharedValue(0);
  const dim = useSharedValue(0);

  /** What the drum has on its other side: how it went. */
  const [mark, setMark] = useState<keyof typeof MARKS>('done');
  /** What the drum is showing. While the label is still `leaving`, it goes on saying what it said. */
  const [stage, setStage] = useState<'label' | 'leaving' | 'mark'>('label');
  const [wasDone, setWasDone] = useState(done);
  if (done !== wasDone) {
    setWasDone(done);
    if (done) {
      setMark('done');
      setStage('leaving');
    }
  }
  const [lit, setLit] = useState(false);

  const turnTo = (next: keyof typeof MARKS) => {
    setMark(next);
    setStage('leaving');
    if (turn.value > 1) turn.value -= 2;
    drawn.value = 0;
    drawn.value = withDelay(90, withSpring(1, PEN));
    turn.value = withSpring(1, springs.snap);
  };
  const show = (outcome: Outcome) => {
    if (outcome === 'busy') {
      setLit(true);
      dim.value = withTiming(1, { duration: 200 });
      // An answer that comes at once needs no waiting to be shown.
      away.value = withDelay(PATIENCE, withTiming(1, { duration: 160 }));
      lap.value = 0;
      if (!still) {
        const once = 700 + lapOf(rim) * 0.95;
        lap.value = withDelay(PATIENCE, withRepeat(withTiming(1, { duration: once, easing: Easing.linear }), -1));
      }
    } else if (outcome === 'over') {
      dim.value = withTiming(0, { duration: 160 });
      // It hurries home, and is the reflection on the top again.
      const left = 1 - lap.value;
      cancelAnimation(lap);
      const home = 140 + 320 * left;
      if (!still) lap.value = withTiming(1, { duration: home, easing: Easing.out(Easing.quad) });
      away.value = withDelay(still ? 0 : home - 120, withTiming(0, { duration: 180 }));
    } else if (outcome === 'done') {
      if (haptics) play('confirm');
      turnTo('done');
      AccessibilityInfo.announceForAccessibility(words.done);
    } else {
      if (haptics) play('refuse');
      // Someone who has turned movement off sees a cross where the tick would be.
      if (still) turnTo('refused');
      else head.value = fling(0, SHAKE);
      AccessibilityInfo.announceForAccessibility(words.refused);
    }
  };
  const { waiting, follow } = useOutcome(busy, done, show);

  useEffect(() => {
    if (stage === 'label') return;
    const next = () => {
      setStage(stage === 'leaving' ? 'mark' : 'label');
      if (stage === 'mark') turn.value = withSpring(2, springs.settle);
    };
    const id = setTimeout(next, stage === 'leaving' ? 300 : 800);
    return () => clearTimeout(id);
  }, [stage, turn]);

  const point = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    // A press from a keyboard has no place. It goes straight down.
    return {
      x: box.width && locationX ? clamp((locationX / box.width) * 2 - 1, -1, 1) : 0,
      y: locationY ? clamp((locationY / box.height) * 2 - 1, -1, 1) : 0,
    };
  };
  const inside = useRef(true);
  const press = (to: 0 | 1) => {
    down.value = withSpring(to, to ? springs.track : springs.settle);
  };

  // The edge under the finger goes down by the same few points on any button, so a small one leans further.
  const across = angle(8, box.width);
  const along = angle(3.5, box.height);
  const give = 1 - clamp(1 - 5 / (box.width || 200), 0.93, 0.985);
  const piece = useAnimatedStyle(() => ({
    transform: [
      { perspective: 620 },
      { translateX: head.value * 9 },
      { translateY: down.value * 1.5 },
      { rotateX: `${-atY.value * along * down.value}deg` },
      { rotateY: `${atX.value * across * down.value + head.value * 9}deg` },
      { scale: 1 - give * down.value },
    ],
  }));
  const shadow = useAnimatedStyle(() => ({ opacity: 1 - 0.55 * down.value }));
  const pressed = useAnimatedStyle(() => ({ opacity: Math.max(down.value, 0.6 * over.value) }));
  const bright = useAnimatedStyle(() => ({ opacity: over.value * (1 - down.value) }));
  const line = useAnimatedStyle(() => ({ opacity: 1 - (kind === 'bare' ? 0.45 : 0) * Math.max(down.value, 0.5 * over.value) }));
  const labelled = useAnimatedStyle(() => {
    const y = drum(turn.value).label;
    return { opacity: (1 - 0.55 * dim.value) * (1 - Math.min(1, Math.abs(y))), transform: [{ translateY: y * box.height * 0.8 }] };
  });
  const checked = useAnimatedStyle(() => {
    const y = drum(turn.value).tick;
    return { opacity: 1 - Math.min(1, Math.abs(y)), transform: [{ translateY: y * box.height * 0.8 }] };
  });

  const colour = disabled ? theme.faint : kind === 'main' ? theme.onSlab : theme.ink;
  // New words from the app wait until nobody is looking, which is while the tick is there.
  const face = useKept({ label, icon, iconAfter }, waiting || stage === 'leaving');
  const draw = (one?: ButtonIcon) =>
    typeof one === 'function' ? one({ size: drawing, color: colour }) : one ? <Icon name={one} size={drawing} color={colour} weight={2.2} /> : null;

  // Given a width, or a share of a row, it fills that.
  const { width, minWidth, height, flex, flexGrow } = StyleSheet.flatten(style) ?? {};
  const filled = wide || [width, minWidth, flex, flexGrow].some((one) => one !== undefined);
  // Only with a height of its own may anything in it grow. On a phone, a child that grows makes a view that takes the
  // height of its content as tall as the whole screen. A browser doesn't do that.
  const tall = height !== undefined && styles.tall;

  return (
    // Takes its place as the parent wants it. If that is the whole width, the button in it still only has its own.
    <View style={[styles.place, wide && styles.wide, style]}>
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, busy: waiting }}
        aria-busy={waiting}
        disabled={disabled}
        hitSlop={size === 'small' ? 6 : 0}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBox({ width, height });
        }}
        {...(disabled || waiting ? null : hover)}
        onPressIn={(e) => {
          if (waiting) return;
          inside.current = true;
          const { x, y } = point(e);
          const moving = down.value > 0.1;
          atX.value = moving ? withSpring(x, springs.track) : x;
          atY.value = moving ? withSpring(y, springs.track) : y;
          press(1);
        }}
        onPressMove={(e) => {
          if (waiting) return;
          const { x, y } = point(e);
          // Phones let go of a button the finger has left. Browsers don't, so it is done here for both.
          const { locationX, locationY } = e.nativeEvent;
          const off = locationX < -OFF || locationX > box.width + OFF || locationY < -OFF || locationY > box.height + OFF;
          if (off === inside.current) {
            inside.current = !off;
            press(off ? 0 : 1);
          }
          atX.value = x;
          atY.value = y;
        }}
        onPressOut={() => {
          press(0);
        }}
        onPress={() => {
          if (waiting || stage !== 'label') return;
          const result = onPress?.();
          if (result instanceof Promise) follow(result);
        }}
        style={[styles.root, { minHeight: least }, round ? { width: least } : filled ? styles.filled : null, tall]}
      >
        <Animated.View pointerEvents="none" style={[tall, piece]}>
          {kind === 'main' && !disabled && !theme.dark ? (
            <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: rim.radius, boxShadow: SHADOW[size] }, shadow]} />
          ) : null}
          {kind === 'bare' ? null : <Surface kind={kind} rim={rim} disabled={disabled} lit={lit} away={away} lap={lap} />}
          {kind === 'quiet' ? (
            <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: rim.radius, backgroundColor: theme.press }, pressed]} />
          ) : null}
          {kind === 'main' && !disabled ? (
            <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: rim.radius, backgroundColor: alpha(theme.onSlab, 0.12) }, bright]} />
          ) : null}
          <View style={[styles.window, tall, { minHeight: least, borderRadius: kind === 'bare' ? 0 : rim.radius }]}>
            <Animated.View style={line}>
              <Animated.View
                style={[styles.line, { gap, minHeight: least, paddingHorizontal: round || kind === 'bare' ? 0 : wide ? 12 : room }, labelled]}
              >
                {draw(face.icon)}
                {round ? null : (
                  <Animated.Text maxFontSizeMultiplier={1.4} numberOfLines={2} style={[text, styles.label, { color: colour }]}>
                    {face.label}
                  </Animated.Text>
                )}
                {draw(face.iconAfter)}
              </Animated.View>
            </Animated.View>
            {kind === 'bare' && lit ? <Underline width={box.width} away={away} lap={lap} colour={colour} /> : null}
            <Animated.View style={[StyleSheet.absoluteFill, styles.line, checked]}>
              <Mark {...MARKS[mark]} drawn={drawn} size={drawing + 4} colour={colour} />
            </Animated.View>
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

/** The latest value, or while `held` the last one from before. */
function useKept<T>(value: T, held: boolean) {
  const kept = useRef(value);
  useLayoutEffect(() => {
    if (!held) kept.current = value;
  });
  return held ? kept.current : value;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Mark({ d, length, drawn, size, colour }: { d: string; length: number; drawn: SharedValue<number>; size: number; colour: string }) {
  // The line is hidden a little further back than its own length, or its square end would show as a dot.
  const pen = useAnimatedProps(() => ({ strokeDashoffset: (length + 1) * (1 - drawn.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <AnimatedPath d={d} fill="none" stroke={colour} strokeWidth={2.4} strokeDasharray={[length, length * 2]} animatedProps={pen} />
    </Svg>
  );
}

/** How many degrees a button of this size leans for its edge to go down by `depth` points. */
function angle(depth: number, size: number) {
  return size ? Math.min(9, (Math.asin(Math.min(1, (2 * depth) / size)) * 180) / Math.PI) : 0;
}

const SIZES = {
  large: { height: 58, radius: 20, room: 26, gap: 10, mark: 20, text: type.label },
  small: { height: 40, radius: 14, room: 16, gap: 7, mark: 16, text: type.smallLabel },
} as const;

const MARKS = {
  done: { d: 'M4 12.5 9.5 18 20 6.5', length: 23.4 },
  refused: { d: 'M6 6 18 18M18 6 6 18', length: 17 },
};
/** How far a finger can stray before the button lets go of it. */
const OFF = 24;
/** Milliseconds before a wait begins to show. */
const PATIENCE = 120;
/** One stroke of a pen, with no bounce at its end. */
const PEN = spring(0.46, 1);
/** Loose enough to swing three times. The throw sets how far. */
const SHAKE = { ...spring(0.2, 0.2), velocity: 34 };

const SHADOW = {
  large: '0px 1px 2px rgba(0,0,0,0.16), 0px 12px 22px -10px rgba(0,0,0,0.3)',
  small: '0px 1px 2px rgba(0,0,0,0.16), 0px 6px 12px -6px rgba(0,0,0,0.26)',
};

const styles = StyleSheet.create({
  place: { maxWidth: '100%' },
  wide: { alignSelf: 'stretch' },
  root: { alignSelf: 'flex-start', maxWidth: '100%', userSelect: 'none' },
  filled: { alignSelf: 'stretch' },
  tall: { flexGrow: 1 },
  window: { justifyContent: 'center', overflow: 'hidden', borderCurve: 'continuous' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  label: { flexShrink: 1, lineHeight: 22, textAlign: 'center', includeFontPadding: false },
});
