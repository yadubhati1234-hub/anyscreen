import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fling, Icon, isDark, play, Press, project, rubber, spring, springs, tabular, type, useHoverAt, useTheme } from '../../foundation';
import { addMonths, format, inRange, monthOf, monthsBetween, placeOf, todayHere, weekdays, weeksOf } from './dates';

export type CalendarProps = {
  /** The chosen day, "2027-01-15", or null while there is none. */
  value: string | null;
  onChange: (day: string) => void;
  /** Days with something on, and how much: one to three points stand under the number. */
  marks?: Readonly<Record<string, number>>;
  min?: string;
  max?: string;
  /** What a week begins with, 0 for Sunday to 6 for Saturday. */
  firstDay?: number;
  /** The phone knows it. For tests and demos. */
  today?: string;
  locale?: string;
  /** Size of the month's name. */
  titleSize?: number;
  /** Height of a week. As wide as a day unless you say. */
  row?: number;
  previousLabel?: string;
  nextLabel?: string;
  /** Another month is in view. */
  onMonth?: (month: string) => void;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const PAGE = spring(0.42, 1);

/** A month to pick a day from. The disc slides from day to day, and a sideways throw brings the next month. */
export function Calendar({
  value,
  onChange,
  marks,
  min,
  max,
  firstDay = 1,
  today = todayHere(),
  locale = 'en',
  titleSize = 30,
  row,
  previousLabel = 'Previous month',
  nextLabel = 'Next month',
  onMonth,
  haptics = true,
  style,
}: CalendarProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  /** Pages are counted from the month it began with. */
  const [origin] = useState(monthOf(value ?? today));
  const [page, setPage] = useState(0);
  const least = min ? monthsBetween(origin, monthOf(min)) : -1200;
  const most = max ? monthsBetween(origin, monthOf(max)) : 1200;

  const at = useSharedValue(0);
  const start = useSharedValue(0);
  const show = (next: number, velocity = 0) => {
    const to = Math.max(least, Math.min(most, next));
    at.value = fling(to, { ...PAGE, velocity });
    if (to === page) return;
    if (haptics) play('tick');
    setPage(to);
    onMonth?.(addMonths(origin, to));
  };

  // A day chosen by the app brings its month along.
  const [seen, setSeen] = useState(value);
  const wanted = value ? monthsBetween(origin, monthOf(value)) : page;
  useEffect(() => {
    if (value === seen) return;
    setSeen(value);
    if (value && wanted !== page) {
      at.value = withSpring(wanted, PAGE);
      setPage(wanted);
    }
  }, [value, seen, wanted, page, at]);

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: () => {
      cancelAnimation(at);
      start.value = at.value;
    },
    onUpdate: (e) => {
      at.value = rubber(start.value - e.translationX / width, least, most, 0.35);
    },
    onDeactivate: (e) => {
      const here = start.value - e.translationX / width;
      const to = Math.round(here - project(e.velocityX) / width);
      const from = Math.round(start.value);
      scheduleOnRN(show, Math.max(from - 1, Math.min(from + 1, to)), -e.velocityX / width);
    },
  });

  const names = useMemo(() => weekdays(locale, firstDay, 'narrow'), [locale, firstDay]);
  const cell = width / 7;
  const line = row ?? cell;
  const month = addMonths(origin, page);
  // Always as tall as the longest month, so that nothing under it jumps.
  return (
    <View style={style}>
      <View style={styles.head}>
        <View accessible accessibilityRole="header" accessibilityLiveRegion="polite" accessibilityLabel={format(month, locale, { month: 'long', year: 'numeric' })} style={[styles.titles, { height: titleSize * 1.25 }]}>
          {[page - 1, page, page + 1].map((p) => (
            <Title key={p} at={at} page={p} size={titleSize} month={format(addMonths(origin, p), locale, { month: 'long' })} year={addMonths(origin, p).slice(0, 4)} />
          ))}
        </View>
        <Press accessibilityLabel={previousLabel} disabled={page <= least} hitSlop={8} onPress={() => show(page - 1)} style={styles.arrow}>
          <Icon name="chevron-left" size={22} color={page <= least ? theme.faint : theme.ink} />
        </Press>
        <Press accessibilityLabel={nextLabel} disabled={page >= most} hitSlop={8} onPress={() => show(page + 1)} style={styles.arrow}>
          <Icon name="chevron-right" size={22} color={page >= most ? theme.faint : theme.ink} />
        </Press>
      </View>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.names}>
        {names.map((n, i) => (
          <Text key={i} maxFontSizeMultiplier={1.3} style={[type.caption, styles.name, { color: theme.quiet }]}>{n}</Text>
        ))}
      </View>
      <GestureDetector gesture={pan}>
        <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.window, { height: line * 6 }]}>
          {width
            ? [page - 1, page, page + 1].map((p) => (
                <Month
                  key={p}
                  at={at}
                  page={p}
                  month={addMonths(origin, p)}
                  width={width}
                  line={line}
                  value={value}
                  today={today}
                  marks={marks}
                  min={min}
                  max={max}
                  firstDay={firstDay}
                  locale={locale}
                  onPress={(day) => {
                    if (haptics) play('tick');
                    setSeen(day);
                    onChange(day);
                  }}
                />
              ))
            : null}
        </View>
      </GestureDetector>
    </View>
  );
}

function Title({ at, page, month, year, size }: { at: SharedValue<number>; page: number; month: string; year: string; size: number }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const off = page - at.value;
    return { opacity: Math.max(0, 1 - Math.abs(off) * 2), transform: [{ translateX: off * size * 1.6 }] };
  });
  return (
    <Animated.Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: size, lineHeight: size * 1.25, letterSpacing: -size * 0.035, color: theme.ink }, style]}>
      {month} <Text style={{ color: theme.quiet, fontWeight: '400', fontSize: size * 0.62, letterSpacing: -size * 0.01 }}>{year}</Text>
    </Animated.Text>
  );
}

type MonthProps = {
  at: SharedValue<number>;
  page: number;
  month: string;
  width: number;
  line: number;
  value: string | null;
  today: string;
  marks?: Readonly<Record<string, number>>;
  min?: string;
  max?: string;
  firstDay: number;
  locale: string;
  onPress: (day: string) => void;
};

const Month = memo(function Month({ at, page, month, width, line, value, today, marks, min, max, firstDay, locale, onPress }: MonthProps) {
  const theme = useTheme();
  const hidden = theme.dark && isDark(theme.gloss);
  const [solid, onSolid] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const cell = width / 7;
  const disc = Math.min(cell, line) - 4;
  const weeks = useMemo(() => weeksOf(month, firstDay), [month, firstDay]);

  const mine = value && monthOf(value) === month ? placeOf(value, firstDay) : null;
  const x = useSharedValue((mine?.column ?? 0) * cell);
  const y = useSharedValue((mine?.row ?? 0) * line);
  const seen = useSharedValue(mine ? 1 : 0);
  const [column, down] = [mine?.column, mine?.row];
  useEffect(() => {
    if (column === undefined || down === undefined) {
      seen.value = withTiming(0, { duration: 140 });
      return;
    }
    // Out of nowhere it opens where it is. From another day it slides over.
    const slides = seen.value > 0.5;
    x.value = slides ? withSpring(column * cell, springs.snap) : column * cell;
    y.value = slides ? withSpring(down * line, springs.snap) : down * line;
    seen.value = withSpring(1, springs.snap);
  }, [column, down, cell, line, x, y, seen]);

  /** The day under a mouse, counted from the first cell. */
  const { at: near, hover } = useHoverAt();
  const light = useAnimatedStyle(() => ({
    opacity: withTiming(near.value < 0 ? 0 : 1, { duration: 120 }),
    transform: [{ translateX: (Math.max(0, near.value) % 7) * cell + (cell - disc) / 2 }, { translateY: Math.floor(Math.max(0, near.value) / 7) * line + (line - disc) / 2 }],
  }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateX: (page - at.value) * width }] }));
  const mark = useAnimatedStyle(() => ({
    opacity: Math.min(1, seen.value * 2),
    transform: [{ translateX: x.value + (cell - disc) / 2 }, { translateY: y.value + (line - disc) / 2 }, { scale: Math.max(0.01, seen.value) }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, sheet]}>
      <Animated.View pointerEvents="none" style={[styles.disc, { width: disc, height: disc, borderRadius: disc / 2, backgroundColor: theme.press }, light]} />
      <Animated.View pointerEvents="none" style={[styles.disc, { width: disc, height: disc, borderRadius: disc / 2, backgroundColor: solid }, mark]} />
      {weeks.map((week, r) => (
        <View key={r} style={[styles.week, { height: line }]}>
          {week.map((day, c) => {
            if (!day) return <View key={c} style={styles.day} />;
            const [on, open, count] = [day === value, inRange(day, min, max), Math.min(3, marks?.[day] ?? 0)];
            const colour = on ? onSolid : open ? theme.ink : theme.faint;
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={format(day, locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                aria-selected={on}
                accessibilityState={{ selected: on, disabled: !open }}
                disabled={!open}
                onPress={() => onPress(day)}
                {...(open ? hover(r * 7 + c) : null)}
                style={styles.day}
              >
                <Text maxFontSizeMultiplier={1.2} style={[tabular, styles.number, { color: colour, fontWeight: on || day === today ? '700' : '400' }]}>
                  {Number(day.slice(8))}
                </Text>
                {day === today && !on ? <View style={[styles.today, { backgroundColor: theme.ink, top: line / 2 + 12 }]} /> : null}
                {count ? (
                  <View style={[styles.marks, { top: line / 2 + (day === today && !on ? 16 : 13) }]}>
                    {Array.from({ length: count }, (_, i) => (
                      <View key={i} style={[styles.mark, { backgroundColor: on ? onSolid : theme.quiet }]} />
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  titles: { flex: 1, overflow: 'hidden' },
  title: { position: 'absolute', left: 0, top: 0, fontWeight: '700', includeFontPadding: false },
  arrow: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  names: { flexDirection: 'row', marginTop: 10, marginBottom: 4 },
  name: { flex: 1, textAlign: 'center' },
  // Clipped at the sides, where the neighbours wait.
  window: { overflow: 'hidden', userSelect: 'none' },
  week: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 19, lineHeight: 24, includeFontPadding: false },
  disc: { position: 'absolute' },
  today: { position: 'absolute', width: 16, height: 2 },
  marks: { position: 'absolute', flexDirection: 'row', gap: 3 },
  mark: { width: 4, height: 4, borderRadius: 2 },
});
