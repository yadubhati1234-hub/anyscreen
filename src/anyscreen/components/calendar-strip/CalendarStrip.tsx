import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type AccessibilityActionEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { alpha, between, buzz, clamp, fling, heardAs, isDark, ltr, play, project, rubber, spring, steppedBy, useHoverOn, useTheme } from '../../foundation';
import { dayOf, isoOf, namesIn, startOf, todayHere } from './dates';
import { Months, MONTHS } from './Months';
import { HIGH, Week } from './Week';

export type CalendarStripProps = {
  /** The chosen day. Days are written as "2027-01-15". */
  value: string;
  onChange: (day: string) => void;
  /** How much is on, from 0 to 1. */
  marks?: Readonly<Record<string, number>>;
  min?: string;
  max?: string;
  /** What a week begins with, 0 for Sunday to 6 for Saturday. */
  firstDay?: number;
  /** The phone knows it. For tests and demos. */
  today?: string;
  /** Another week leaves the chosen day alone, and the block goes off the page with it. */
  stays?: boolean;
  /** The block runs on into something of the same colour that stands below. */
  joined?: boolean;
  /** What a screen reader calls it. The chosen day is read after it. */
  label?: string;
  locale?: string;
  color?: string;
  onColor?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A week arrives without going past, a block may, a little. */
const PAGE = spring(0.44, 1);
const SLIDE = spring(0.34, 0.84);
const ROUND = 14;

/** A row of days with one solid block over the chosen one. */
export function CalendarStrip(props: CalendarStripProps) {
  const [width, setWidth] = useState(0);
  // Its place on the page is known before its width, so nothing below it jumps.
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.root, ltr, props.style]}>
      {width ? <Strip key={props.firstDay} {...props} width={width} /> : null}
    </View>
  );
}

function Strip({ value, onChange, marks, min, max, firstDay = 1, today, stays = false, joined = false, label = 'Day', locale, color, onColor, haptics = true, width }: CalendarStripProps & { width: number }) {
  const theme = useTheme();
  const own = theme.dark && isDark(theme.gloss) ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const [fill, ink] = [color ?? own[0], onColor ?? own[1]];
  /** Of the block's own colour, so that a bar looks like a block that hasn't come up yet. */
  const pale = between(theme.ground, fill, 0.26);
  const names = useMemo(() => namesIn(locale), [locale]);
  const now = today ? dayOf(today) : todayHere();
  const [low, high] = [min ? dayOf(min) : -1e6, max ? dayOf(max) : 1e6];
  const column = width / 7;

  // Weeks are counted from the one that was shown first, and columns from the left.
  const [base] = useState(() => startOf(dayOf(value), firstDay));
  const weekOf = (day: number) => (startOf(day, firstDay) - base) / 7;
  const chosen = dayOf(value);
  const week = useSharedValue(weekOf(chosen));
  const [middle, setMiddle] = useState(() => weekOf(chosen));
  /** The week the block is in, and its column there. */
  const home = useSharedValue(weekOf(chosen));
  const spot = useSharedValue(chosen - startOf(chosen, firstDay));
  const block = useDerivedValue(() => (spot.value + (stays ? (home.value - week.value) * 7 : 0)) * column, [stays, column]);
  useAnimatedReaction(
    () => Math.round(week.value),
    (at, before) => {
      if (before !== null && at !== before) scheduleOnRN(setMiddle, at);
    },
  );

  const told = useRef(value);
  const tell = (day: number) => {
    const iso = isoOf(day);
    if (iso === told.current) return;
    told.current = iso;
    onChange(iso);
  };
  const go = (day: number) => {
    const to = weekOf(day);
    const off = to - Math.round(week.value);
    // From far away it comes in from the week next to it.
    if (Math.abs(off) > 2) {
      week.value = to - Math.sign(off);
      setMiddle(to);
    }
    if (stays) spot.value += (home.value - to) * 7;
    home.value = to;
    week.value = withSpring(to, PAGE);
    spot.value = withSpring(day - startOf(day, firstDay), SLIDE);
  };
  useLayoutEffect(() => {
    if (value === told.current) return;
    told.current = value;
    go(dayOf(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  /** What the finger has: the weeks or the block. */
  const holds = useSharedValue(false);
  const from = useSharedValue(0);
  const last = useSharedValue(0);
  const [first, final] = [weekOf(low), weekOf(high)];
  /** The columns of a week that can be chosen. */
  const within = (w: number, at: number) => {
    'worklet';
    const start = base + w * 7;
    return clamp(at, Math.max(0, low - start), Math.min(6, high - start));
  };
  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    // @ts-expect-error Missing from the types. Lets a browser scroll the page from here.
    touchAction: 'pan-y',
    onBegin: (e) => {
      holds.value = e.x >= block.value && e.x < block.value + column;
    },
    onActivate: (e) => {
      if (holds.value) {
        cancelAnimation(spot);
        from.value = spot.value - e.translationX / column;
        last.value = Math.round(spot.value);
        if (haptics) buzz('grab');
      } else {
        last.value = Math.round(week.value);
        cancelAnimation(week);
        from.value = week.value + e.translationX / width;
      }
    },
    onUpdate: (e) => {
      if (!holds.value) {
        week.value = rubber(from.value - e.translationX / width, first, final, 0.3);
        return;
      }
      const at = Math.round(week.value);
      const pulled = from.value + e.translationX / column;
      spot.value = rubber(pulled, within(at, 0), within(at, 6), 0.4);
      const next = within(at, Math.round(pulled));
      if (next === last.value) return;
      last.value = next;
      if (haptics) buzz('tick');
      scheduleOnRN(tell, base + at * 7 + next);
    },
    onDeactivate: (e) => {
      if (holds.value) {
        spot.value = fling(last.value, { ...SLIDE, velocity: e.velocityX / column });
        return;
      }
      const speed = -e.velocityX / width;
      const to = clamp(Math.round(week.value + project(speed, 0.994)), Math.max(first, last.value - 1), Math.min(final, last.value + 1));
      week.value = fling(to, { ...PAGE, velocity: speed });
      if (to === last.value) return;
      if (haptics) buzz('tick');
      if (stays) return;
      home.value = to;
      const at = within(to, Math.round(spot.value));
      spot.value = withSpring(at, SLIDE);
      scheduleOnRN(tell, base + to * 7 + at);
    },
  });
  const choose = (at: number) => {
    const day = base + at;
    if (day < low || day > high) return;
    if (haptics && isoOf(day) !== value) play('tick');
    tell(day);
    go(day);
  };
  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error As above.
    touchAction: 'pan-y',
    onActivate: (e) => scheduleOnRN(choose, Math.round(week.value) * 7 + clamp(Math.floor(e.x / column), 0, 6)),
  });
  const hands = useSimultaneousGestures(tap, pan);

  const { at: near, hover } = useHoverOn((x) => {
    const at = clamp(Math.floor(x / column), 0, 6);
    const day = base + Math.round(week.value) * 7 + at;
    return day >= low && day <= high ? at : -1;
  });
  const light = useAnimatedStyle(() => ({ opacity: near.value < 0 ? 0 : 1, transform: [{ translateX: Math.max(0, near.value) * column }] }), [column]);
  const under = useAnimatedStyle(() => ({ transform: [{ translateX: -week.value * width }] }), [width]);
  const over = useAnimatedStyle(() => ({ transform: [{ translateX: block.value }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: -block.value - week.value * width }] }), [width]);
  const print = (tone: string, quiet: string, faint: string, bar?: string) =>
    [-2, -1, 0, 1, 2].map((i) => (
      <Week key={middle + i} start={base + (middle + i) * 7} left={(middle + i) * width} wide={column} marks={marks} today={now} min={low} max={high} names={names} ink={tone} quiet={quiet} faint={faint} bar={bar} />
    ));
  const step = (e: AccessibilityActionEvent) => choose(chosen + (e.nativeEvent.actionName === 'increment' ? 1 : -1) - base);
  const full = marks?.[value];
  return (
    <>
      <Months base={base} from={base + (middle - 2) * 7} to={base + (middle + 3) * 7 - 1} week={week} width={width} names={names} color={theme.ink} />
      <GestureDetector gesture={hands}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          {...heardAs({ text: full === undefined ? names.full(chosen) : `${names.full(chosen)}, ${names.share(full)}` })}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          {...steppedBy(step)}
          {...hover}
          style={styles.row}
        >
          <Animated.View style={[styles.block, { width: column }, light]}>
            <View style={[styles.window, joined && styles.open, { backgroundColor: theme.press }]} />
          </Animated.View>
          <Animated.View style={[styles.days, under]}>{print(theme.ink, theme.quiet, theme.faint, pale)}</Animated.View>
          <Animated.View style={[styles.block, { width: column }, over]}>
            {joined ? (
              <Svg width={column + 2 * ROUND} height={ROUND} style={styles.feet}>
                <Path d={`M0 ${ROUND}A${ROUND} ${ROUND} 0 0 0 ${ROUND} 0H${ROUND + column}A${ROUND} ${ROUND} 0 0 0 ${column + 2 * ROUND} ${ROUND}Z`} fill={fill} />
              </Svg>
            ) : null}
            <View style={[styles.window, joined && styles.open, { backgroundColor: fill }]}>
              <Animated.View style={[styles.days, back]}>{print(ink, ink, alpha(ink, 0.5))}</Animated.View>
            </View>
          </Animated.View>
        </View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  root: { height: MONTHS + HIGH, userSelect: 'none' },
  row: { position: 'absolute', left: 0, right: 0, bottom: 0, height: HIGH, overflow: 'hidden', cursor: 'pointer' },
  days: { position: 'absolute', left: 0, top: 0, height: HIGH, width: 0 },
  block: { position: 'absolute', left: 0, top: 0, bottom: 0, pointerEvents: 'none' },
  window: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: ROUND, borderCurve: 'continuous', overflow: 'hidden' },
  open: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  feet: { position: 'absolute', left: -ROUND, bottom: 0 },
});
