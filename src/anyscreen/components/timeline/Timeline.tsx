import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, makeMutable, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { between, buzz, clamp, fling, heardAs, isDark, ltr, mouse, play, project, rubber, spring, springs, steppedBy, tabular, useTheme } from '../../foundation';
import { Column } from './Column';
import { type Places, placesOf, timeAt, type TimelineItem, yAt } from './places';
import { fitsNote, headOf, LARGEST, Words } from './Words';

export type TimelineProps = {
  /** In any order. Times are minutes since midnight. */
  items: readonly TimelineItem[];
  /** The present, in minutes since midnight. The mark goes there. */
  now: number;
  /** Called while the mark is dragged, at every minute. Without it, it can't be dragged. */
  onNow?: (now: number) => void;
  /** Points for one hour. */
  perHour?: number;
  /** The least distance from one title to the next. Shorter things are drawn longer than they are. */
  min?: number;
  /** The whole day takes at least this much, so it can fill a page: an hour gets longer until it does. */
  tall?: number;
  /** The line goes on this far above the first item and below the last one, to the edges of a page for example. */
  run?: { above: number; below: number };
  /** How a time is written, and how long a gap is. */
  clock?: (minutes: number) => string;
  length?: (minutes: number) => string;
  /** Gaps shorter than this have no length beside them. In minutes. */
  gapFrom?: number;
  onPress?: (item: TimelineItem) => void;
  /** What opens under an item after a tap. The line grows by what is missing beside it. */
  renderDetail?: (item: TimelineItem) => ReactNode;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A day down the page, true to scale: what takes twice as long is twice as long. */
export function Timeline({
  items,
  now,
  onNow,
  perHour = 56,
  min = 44,
  tall,
  run = NONE,
  clock = plain,
  length = inWords,
  gapFrom = 30,
  onPress,
  renderDetail,
  haptics = true,
  style,
}: TimelineProps) {
  const theme = useTheme();
  const { ink, quiet, ground } = theme;
  const solid = theme.dark && isDark(theme.gloss) ? theme.slab : theme.gloss;
  // What is going on is strong, what has been is a tint of the same, and what is to come is grey.
  const tones = useMemo(
    () => ({ now: solid, been: between(ground, solid, theme.dark ? 0.5 : 0.36), next: between(ground, ink, theme.dark ? 0.2 : 0.1) }),
    [ground, solid, ink, theme.dark],
  );
  const scale = Math.min(LARGEST, Math.max(1, useWindowDimensions().fontScale));
  const [width, setWidth] = useState(0);
  const bar = Math.round(clamp(width * 0.082, 26, 44));

  // Titles and notes may change at any minute, the picture only changes with the times.
  const times = items.map(({ id, from, to, kind }) => [id, from, to, kind].join()).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const places = useMemo(() => placesOf(items, { perHour, min: min * scale, tall }), [times, perHour, min, scale, tall]);
  const { at, y, rows, gaps, printed } = places;
  const [open, setOpen] = useState<string | null>(null);

  // Beside an open item the line is longer, and everything below stands lower by as much.
  const count = rows.length;
  const extras = useMemo<SharedValue<number>[]>(() => Array.from({ length: count }, () => makeMutable(0)), [count]);
  const ys = useDerivedValue(
    () =>
      y.map((rest) => {
        let more = 0;
        for (let k = 0; k < rows.length; k++) {
          const [top, end] = [y[rows[k].a], y[rows[k].b]];
          if (end > top) more += extras[k].value * clamp((rest - top) / (end - top), 0, 1);
        }
        return rest + more;
      }),
    [y, rows, extras],
  );

  const mark = useSharedValue(now);
  const over = useSharedValue(0);
  const byUser = useSharedValue(false);
  const [shown, setShown] = useState(now);
  const reported = useRef(now);
  const latest = useRef({ onNow, onPress, items });
  useEffect(() => {
    latest.current = { onNow, onPress, items };
  });
  useLayoutEffect(() => {
    if (now === reported.current) return;
    reported.current = now;
    byUser.value = false;
    mark.value = withSpring(now, GO);
  }, [now, mark, byUser]);
  const change = (next: number, byHand: boolean) => {
    setShown(next);
    if (!byHand || next === reported.current) return;
    reported.current = next;
    latest.current.onNow?.(next);
  };
  useAnimatedReaction(
    () => Math.round(mark.value),
    (next, before) => {
      if (before !== null && next !== before) scheduleOnRN(change, next, byUser.value);
    },
  );
  // Felt wherever something begins or ends.
  useAnimatedReaction(
    () => at.findLastIndex((time) => time <= mark.value),
    (next, before) => {
      if (before !== null && next !== before && byUser.value && haptics) buzz('notch');
    },
    [at, haptics],
  );

  // The items that are going on have the strong tone. As a text, so that the bars are only drawn again when it changes.
  const until = places.items.flatMap((item, k) => (item.to !== undefined && item.from <= shown && shown < item.to ? [k] : [])).join();
  const total = y.length - 1;
  const markY = useDerivedValue(() => yAt(at, ys.value, mark.value) + over.value, [at]);
  const grab = useSharedValue(0);
  const moved = useSharedValue(0);
  const pan = usePanGesture({
    enabled: !!onNow,
    minDistance: mouse ? 1 : 3,
    // @ts-expect-error Missing from the types. Only the mark itself takes hold, everywhere else the page scrolls.
    touchAction: onNow ? 'none' : 'auto',
    onActivate: (e) => {
      cancelAnimation(mark);
      byUser.value = true;
      if (haptics) buzz('grab');
      grab.value = markY.value - e.translationY;
    },
    onUpdate: (e) => {
      moved.value = performance.now();
      const [to, end] = [grab.value + e.translationY, ys.value[total]];
      mark.value = timeAt(at, ys.value, to);
      over.value = rubber(to, 0, end, GIVE) - clamp(to, 0, end);
    },
    onDeactivate: (e) => {
      // A finger that rested before it left isn't throwing, but browsers still report its last speed.
      const speed = e.canceled || performance.now() - moved.value > STILL ? 0 : e.velocityY;
      const here = yAt(at, ys.value, mark.value);
      const perPoint = (timeAt(at, ys.value, here + 1) - timeAt(at, ys.value, here - 1)) / 2;
      const goal = Math.round(timeAt(at, ys.value, here + project(speed, 0.985)));
      over.value = withSpring(0, springs.snap);
      mark.value = fling(goal, { ...REST, velocity: speed * perPoint }, (finished) => {
        if (finished) byUser.value = false;
      });
    },
  });

  const opens = !!renderDetail;
  const box = useAnimatedStyle(() => ({ height: ys.value[total] ?? 0 }), [total]);
  const been = useAnimatedStyle(() => ({ height: markY.value + run.above }), [run.above]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: markY.value }] }));
  const press = useCallback(
    (k: number) => {
      const { id } = places.items[k];
      if (haptics) play('tick');
      latest.current.onPress?.(latest.current.items.find((item) => item.id === id)!);
      if (opens) setOpen((before) => (before === id ? null : id));
    },
    [places, haptics, opens],
  );
  const pressable = opens || !!onPress;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.box, ltr, style]}>
      {width ? (
        <Animated.View style={box}>
          <View pointerEvents="box-none" style={[styles.column, { width: bar }]}>
            <Column {...{ places, ys, run }} tone={tones.next} width={bar} onPress={pressable ? press : undefined} />
          </View>
          <Animated.View pointerEvents="none" style={[styles.column, styles.been, { top: -run.above, width: bar }, been]}>
            <View style={{ top: run.above }}>
              <Column {...{ places, ys, run }} tone={tones.been} strong={tones.now} until={until} width={bar} />
            </View>
          </Animated.View>
          {printed.map((i) => (
            <Printed key={i} i={i} ys={ys} mark={markY} colour={quiet}>
              {clock(at[i])}
            </Printed>
          ))}
          {gaps.map(({ a, b, minutes }) =>
            minutes >= gapFrom && isFree(places, a, b, scale) ? (
              <Between key={a} {...{ a, b, ys }} left={TIMES + bar + BESIDE} colour={quiet}>
                {length(minutes)}
              </Between>
            ) : null,
          )}
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { left: TIMES }]}>
            {rows.map((_, k) => {
              const item = items.find(({ id }) => id === places.items[k].id)!;
              return (
                <Words
                  key={item.id}
                  {...{ k, item, places, ys, scale, renderDetail }}
                  extra={extras[k]}
                  past={shown >= (item.to ?? item.from)}
                  open={open === item.id}
                  when={item.to ? `${clock(item.from)} to ${clock(item.to)}` : clock(item.from)}
                  indent={bar + BESIDE}
                  onPress={pressable ? press : undefined}
                />
              );
            })}
          </View>
          <Animated.View pointerEvents="box-none" style={[styles.mark, { width: TIMES + bar + OUT }, line]}>
            <View style={[styles.cut, { backgroundColor: ground, width: bar + 2 * OUT }]} />
            <View style={[styles.line, { backgroundColor: ink, width: bar + 2 * OUT }]} />
            <GestureDetector gesture={pan}>
              <View
                accessible
                accessibilityRole={onNow ? 'adjustable' : 'text'}
                accessibilityLabel="Now"
                {...heardAs({ text: clock(shown) })}
                accessibilityActions={onNow ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
                {...steppedBy(onNow ? ((e) => onNow?.(clamp(shown + (e.nativeEvent.actionName === 'increment' ? 15 : -15), at[0], at[total]))) : undefined)}
                style={[styles.hold, onNow && mouse ? styles.hand : null]}>
                <Text maxFontSizeMultiplier={1} style={[styles.now, tabular, { color: ink }]}>
                  {clock(shown)}
                </Text>
              </View>
            </GestureDetector>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** A time beside the bars. It fades where the time of the mark needs its place, and comes back behind it. */
function Printed({ i, ys, mark, colour, children }: { i: number; ys: SharedValue<number[]>; mark: SharedValue<number>; colour: string; children: string }) {
  const place = useAnimatedStyle(() => {
    const top = ys.value[i];
    const near = clamp((FAR - Math.abs(top + 10 - mark.value)) / (FAR - NEAR), 0, 1);
    return { opacity: 1 - near, transform: [{ translateY: top }, { translateX: -ASIDE * near }] };
  }, [i]);
  return (
    <Animated.View pointerEvents="none" aria-hidden style={[styles.printed, place]}>
      <Text maxFontSizeMultiplier={1} style={[styles.time, tabular, { color: colour }]}>
        {children}
      </Text>
    </Animated.View>
  );
}

/** Whether there is room for a line of text in the middle of a gap, between the words above it and the next title. */
function isFree({ y, rows }: Places, a: number, b: number, scale: number) {
  const row = rows.findLast((one) => y[one.a] < y[a])!;
  const words = y[row.a] + row.under + headOf(fitsNote(row.room, scale), scale);
  const middle = (y[a] + y[b]) / 2;
  return y[b] - middle >= 17 && middle - 10 >= words - 2;
}

/** How long nothing happens, in the middle of the gap. */
function Between({ a, b, ys, left, colour, children }: { a: number; b: number; ys: SharedValue<number[]>; left: number; colour: string; children: string }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: (ys.value[a] + ys.value[b]) / 2 - 10 }] }), [a, b]);
  return (
    <Animated.View pointerEvents="none" style={[styles.between, { left }, place]}>
      <Text maxFontSizeMultiplier={1} style={[styles.time, { color: colour }]}>
        {children}
      </Text>
    </Animated.View>
  );
}

const plain = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const inWords = (minutes: number) => [minutes >= 60 ? `${Math.floor(minutes / 60)} h` : '', minutes % 60 ? `${minutes % 60} min` : ''].filter(Boolean).join(' ');
const NONE = { above: 0, below: 0 };
/** The times on the left, the bars, and then the words. */
const TIMES = 76;
const BESIDE = 16;
/** The mark sticks out of the bars by this much on both sides. */
const OUT = 6;
/** A printed time begins to fade at `FAR` points from the mark, is gone at `NEAR`, and moves aside by this much meanwhile. */
const ASIDE = 10;
const FAR = 34;
const NEAR = 22;
/** How far past an end the mark can be pulled, in points. */
const GIVE = 16;
/** After so many milliseconds without moving, a finger is resting. */
const STILL = 80;
const REST = { ...spring(0.4, 1), energyThreshold: 1e-5 };
/** To a time that was set from outside. */
const GO = { ...spring(0.7, 1), energyThreshold: 1e-5 };

const styles = StyleSheet.create({
  box: { overflow: 'visible', userSelect: 'none' },
  column: { position: 'absolute', left: TIMES, top: 0, bottom: 0 },
  been: { overflow: 'hidden', bottom: undefined },
  printed: { position: 'absolute', left: 0, top: 0, width: TIMES - 12, alignItems: 'flex-end' },
  time: { fontSize: 13, lineHeight: 20 },
  between: { position: 'absolute', top: 0 },
  mark: { position: 'absolute', left: 0, top: -22, height: 44, justifyContent: 'center' },
  cut: { position: 'absolute', right: 0, height: 8 },
  line: { position: 'absolute', right: 0, height: 2, borderRadius: 1 },
  hold: { height: 44, justifyContent: 'center' },
  hand: { cursor: 'pointer' },
  now: { width: TIMES - 12, textAlign: 'right', fontSize: 14, lineHeight: 20, fontWeight: '700' },
});
