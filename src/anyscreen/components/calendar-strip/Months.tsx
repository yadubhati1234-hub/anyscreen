import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { clamp, mix } from '../../foundation';
import { firstOf, monthOf, namesIn } from './dates';

type MonthsProps = {
  /** The first day of the first week that was shown, and the days that are drawn. */
  base: number;
  from: number;
  to: number;
  week: SharedValue<number>;
  width: number;
  names: ReturnType<typeof namesIn>;
  color: string;
};

/** The names of the months. Each stands over its first day, waits at the left edge while its month lasts, and is pushed out by the next. */
export function Months({ from, to, ...rest }: MonthsProps) {
  const first = monthOf(from);
  const months = useMemo(() => Array.from({ length: monthOf(to) - first + 1 }, (_, i) => first + i), [first, to]);
  const widths = useSharedValue<Record<number, number>>({});
  return months.map((month) => <Month key={month} month={month} widths={widths} {...rest} />);
}

type MonthProps = Omit<MonthsProps, 'from' | 'to'> & { month: number; widths: SharedValue<Record<number, number>> };

function Month({ month, base, week, width, widths, names, color }: MonthProps) {
  const text = names.month(month);
  const [start, next] = [firstOf(month) - base, firstOf(month + 1) - base];
  const style = useAnimatedStyle(() => {
    const column = width / 7;
    const place = (day: number, wide: number, at: number) => {
      'worklet';
      const over = (day - at * 7) * column;
      const last = width - INSET - wide;
      // Over one of the last days there is no room for all of it, so it comes in as fast as that day does.
      return over + INSET <= last ? Math.max(SIDE, over + INSET) : mix(over + INSET, last, clamp((width - over) / column, 0, 1));
    };
    const [wide, beside] = [widths.value[month] ?? GUESS, widths.value[month + 1] ?? GUESS];
    const x = Math.min(place(start, wide, week.value), place(next, beside, week.value) - GAP - wide);
    // In the week that two months share there may be no room for both. Then this one is gone by the time the page rests.
    const missing = SIDE - (place(next, beside, Math.floor(next / 7)) - GAP - wide);
    return { opacity: clamp(1 - (SIDE - x) / (missing > 0 ? Math.min(FADE, missing) : FADE), 0, 1), transform: [{ translateX: x }] };
  }, [month, start, next, width]);
  return (
    <Animated.View
      onLayout={(e) => {
        const wide = e.nativeEvent.layout.width;
        widths.modify((all) => {
          'worklet';
          all[month] = wide;
          return all;
        });
      }}
      style={[styles.month, style]}
    >
      <Text allowFontScaling={false} numberOfLines={1} style={[styles.name, { color }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const SIDE = 24;
/** From the left edge of a column to its number, about. */
const INSET = 13;
const GAP = 12;
/** It fades on its way out, over this distance. */
const FADE = 32;
/** Until it has been measured. */
const GUESS = 130;

export const MONTHS = 48;

const styles = StyleSheet.create({
  month: { position: 'absolute', left: 0, top: 0 },
  name: { fontSize: 24, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
});
