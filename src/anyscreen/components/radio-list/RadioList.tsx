import { useCallback, useEffect, useRef, useState } from 'react';
import { I18nManager, type LayoutRectangle, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, buzz, clamp, fling, progress, rubber, spring, springs, tabular, type, useHover, useTheme } from '../../foundation';
import { Ball } from './Ball';
import { closest, falling, fallTime, impact, reachOf, sideAt, stretchOf } from './flight';

export type RadioOption<T extends string = string> = {
  value: T;
  label: string;
  detail?: string;
  /** Something short beside the ring, such as a price. */
  aside?: string;
  disabled?: boolean;
};

export type RadioListProps<T extends string = string> = {
  options: readonly RadioOption<T>[];
  /** `null` while nothing has been chosen. */
  selected: T | null;
  /** Called on a tap, and as the ball is carried past each ring. */
  onSelect: (value: T) => void;
  /** What is being chosen, for example "Delivery". Read out by VoiceOver and TalkBack. */
  label: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** One choice out of several: a row of rings and a single ball, which lies in one of them. */
export function RadioList<T extends string>({ options, selected, onSelect, label, haptics = true, style }: RadioListProps<T>) {
  const still = useReducedMotion();
  const [rows, setRows] = useState<Record<string, LayoutRectangle>>({});
  const rings = options.map(({ value, disabled }) => {
    const row = rows[value];
    return row && !disabled ? row.y + row.height / 2 : null;
  });
  const row = selected === null ? undefined : rows[selected];
  const home = row ? row.y + row.height / 2 : null;

  const y = useSharedValue(home ?? 0);
  /** The trip it is on, for the way it swings out to the side. */
  const trip = useSharedValue(STILL);
  /** Runs after the ball. How far it is behind says how fast the ball is going. */
  const tail = useSharedValue(home ?? 0);
  const held = useSharedValue(0);
  const there = useSharedValue(0);
  const grip = useSharedValue(0);
  const finger = useSharedValue(0);
  /** How far it still is from the finger that caught it. It is let go of over the next few frames. */
  const slackX = useSharedValue(0);
  const slackY = useSharedValue(0);
  const over = useSharedValue(-1);
  const holding = useRef(false);
  /** Only what the person does is felt. */
  const byHand = useSharedValue(false);

  const go = useCallback(
    (to: number) => {
      'worklet';
      const { from, to: before, side, reach } = trip.value;
      const start = y.value;
      const way = to - start;
      const now = from === before ? 0 : sideAt((start - from) / (before - from), side, reach);
      trip.value = { from: start, to, side: now, reach: still ? 0 : reachOf(way) };
      const land = (done?: boolean) => {
        'worklet';
        if (!done) return;
        if (byHand.value && haptics) buzz('land');
        byHand.value = false;
      };
      if (way >= 0) {
        // Down: it falls, hits the edge of the ring and knocks once.
        y.value = withTiming(to, { duration: fallTime(way), easing: falling }, (done) => {
          land(done);
          if (done && !still) y.value = fling(to, { ...KNOCK, velocity: impact(way) * 0.2 });
        });
      } else {
        // Up: it is thrown a little too high, and drops in.
        const high = Math.min(7, -way * 0.1);
        y.value = withTiming(to - high, { duration: fallTime(way) * 1.1, easing: Easing.out(Easing.quad) }, (up) => {
          if (!up) return;
          y.value = withTiming(to, { duration: fallTime(high) * 1.4, easing: Easing.in(Easing.quad) }, (done) => {
            land(done);
            if (done && !still) y.value = fling(to, { ...KNOCK, velocity: 70 });
          });
        });
      }
    },
    [y, trip, byHand, haptics, still],
  );

  const was = useRef<{ selected: T | null; home: number | null }>({ selected: null, home: null });
  useEffect(() => {
    const last = was.current;
    was.current = { selected, home };
    if (home === null) {
      there.value = withTiming(0, { duration: 160 });
    } else if (last.home === null) {
      y.value = home;
      tail.value = home;
      // Already chosen when the screen opened: it simply lies there. Chosen now: it is put in.
      there.value = last.selected === selected || !byHand.value ? 1 : withSpring(1, springs.snap);
    } else if (holding.current) {
      return;
    } else if (last.selected !== selected) {
      go(home);
    } else if (last.home !== home) {
      // The list was laid out again, and the ring takes its ball along.
      cancelAnimation(y);
      y.value = home;
      tail.value = home;
      trip.value = STILL;
    }
  }, [selected, home, go, y, tail, there, trip, byHand]);

  useAnimatedReaction(
    () => y.value,
    (now) => {
      tail.value = withSpring(now, springs.track);
    },
    [],
  );

  const hold = () => {
    holding.current = true;
  };
  const release = (ring: number | null) => {
    holding.current = false;
    // Its place is the one `selected` says, also when the app didn't go along. It gets a moment to say so.
    setTimeout(() => {
      const { home: there } = was.current;
      if (!holding.current && there !== null && there !== ring) go(there);
    }, 80);
  };
  const pass = (index: number) => onSelect(options[index].value);
  const open = rings.filter((ring) => ring !== null);

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    failOffsetX: [-14, 14],
    enabled: open.length > 0,
    onBegin: (e) => {
      finger.value = e.absoluteY;
      held.value = withSpring(1, springs.track);
    },
    onActivate: (e) => {
      const { from, to, side, reach } = trip.value;
      slackX.value = from === to ? 0 : sideAt((y.value - from) / (to - from), side, reach);
      slackX.value = withSpring(0, springs.track);
      trip.value = STILL;
      cancelAnimation(y);
      grip.value = y.value;
      slackY.value = e.absoluteY - finger.value;
      over.value = closest(y.value, rings);
      byHand.value = false;
      if (haptics) buzz('grab');
      scheduleOnRN(hold);
    },
    onUpdate: (e) => {
      slackY.value *= 0.7;
      y.value = rubber(grip.value + e.absoluteY - finger.value - slackY.value, open[0], open[open.length - 1], 26);
      const now = closest(y.value, rings);
      if (now === over.value || now < 0) return;
      over.value = now;
      if (haptics) buzz('notch');
      scheduleOnRN(pass, now);
    },
    onDeactivate: (e) => {
      const ring = rings[over.value];
      if (typeof ring === 'number') y.value = fling(ring, { ...springs.settle, velocity: clamp(e.velocityY, -900, 900) });
      scheduleOnRN(release, ring ?? null);
    },
    onFinalize: () => {
      held.value = withSpring(0, springs.settle);
    },
  });

  const lift = useSharedValue(0);
  const flying = useAnimatedStyle(() => {
    const { from, to, side, reach } = trip.value;
    const x = from === to ? slackX.value : sideAt((y.value - from) / (to - from), side, reach);
    const long = stretchOf(y.value - tail.value);
    lift.value = Math.max(held.value, progress(x, 0, 9));
    const grown = 1 + 0.1 * lift.value + 0.45 * (1 - there.value);
    return {
      opacity: progress(there.value, 0, 0.4),
      transform: [
        { translateX: I18nManager.isRTL ? -x : x },
        { translateY: y.value - GRASP / 2 - 12 * (1 - there.value) },
        { scaleX: grown / Math.sqrt(long) },
        { scaleY: grown * long },
      ],
    };
  });

  const choose = (value: T) => {
    if (value === selected) return;
    byHand.value = true;
    onSelect(value);
  };

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={style}>
      {options.map((option) => (
        <Row
          key={option.value}
          option={option}
          chosen={option.value === selected}
          onPress={() => choose(option.value)}
          onPlace={(place) => setRows((all) => ({ ...all, [option.value]: place }))}
        />
      ))}
      {home === null ? null : (
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.ball, flying]}>
            <Ball size={RING} lift={lift} />
          </Animated.View>
        </GestureDetector>
      )}
    </View>
  );
}

type RowProps = {
  option: RadioOption;
  chosen: boolean;
  onPress: () => void;
  onPlace: (place: LayoutRectangle) => void;
};

function Row({ option: { label, detail, aside, disabled = false }, chosen, onPress, onPlace }: RowProps) {
  const theme = useTheme();
  const press = useSharedValue(0);
  const { over, hover } = useHover();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[label, detail, aside].filter(Boolean).join(', ')}
      accessibilityState={{ checked: chosen, disabled }}
      aria-checked={chosen}
      aria-disabled={disabled}
      disabled={disabled}
      onLayout={(e) => onPlace(e.nativeEvent.layout)}
      {...(disabled ? null : hover)}
      onPressIn={() => {
        press.value = withSpring(1, springs.track);
      }}
      onPressOut={() => {
        press.value = withSpring(0, springs.settle);
      }}
      onPress={onPress}
      style={[styles.row, disabled && styles.off]}
    >
      <View style={styles.words}>
        <Text style={[type.label, styles.label, { color: theme.ink }]}>{label}</Text>
        {detail ? <Text style={[type.small, styles.detail, { color: theme.quiet }]}>{detail}</Text> : null}
      </View>
      {aside ? <Text style={[type.body, tabular, styles.label, { color: theme.ink }]}>{aside}</Text> : null}
      <Ring press={press} over={over} />
    </Pressable>
  );
}

/** It opens a little under the finger, ready for the ball. */
function Ring({ press, over }: { press: SharedValue<number>; over: SharedValue<number> }) {
  const theme = useTheme();
  const opening = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.14 * press.value }] }));
  const near = useAnimatedStyle(() => ({ opacity: Math.max(over.value, press.value) }));
  const line = theme.dark ? 0.42 : 0.44;
  return (
    <Animated.View style={[styles.ring, { backgroundColor: theme.dark ? alpha(theme.ink, 0.04) : theme.raised, boxShadow: `inset 0px 0px 0px 1.5px ${alpha(theme.ink, line)}` }, opening]}>
      <Animated.View style={[styles.ring, { backgroundColor: theme.wash, boxShadow: `inset 0px 0px 0px 1.75px ${theme.tint}` }, near]} />
    </Animated.View>
  );
}

const STILL = { from: 0, to: 0, side: 0, reach: 0 };

const RING = 26;
/** What a finger can take hold of. */
const GRASP = 48;
/** Hard against hard: it is over in a tenth of a second. */
const KNOCK = spring(0.14, 0.42);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingVertical: 10, userSelect: 'none' },
  off: { opacity: 0.38 },
  words: { flex: 1 },
  label: { lineHeight: 23 },
  detail: { marginTop: 1, lineHeight: 20 },
  ring: { width: RING, height: RING, borderRadius: RING / 2 },
  ball: {
    position: 'absolute',
    top: 0,
    end: (RING - GRASP) / 2,
    width: GRASP,
    height: GRASP,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
