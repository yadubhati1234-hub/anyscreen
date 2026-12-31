import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { clamp, mix } from '../../foundation';
import { isoOf, namesIn } from './dates';

export const HIGH = 112;
/** A day with nothing on has no bar, one with something at least the first height, and a full one the second. */
const BAR = [4, 28] as const;

type WeekProps = {
  /** The first day of it. */
  start: number;
  /** From the left edge of the first week that was shown. */
  left: number;
  wide: number;
  marks?: Readonly<Record<string, number>>;
  today: number;
  min: number;
  max: number;
  names: ReturnType<typeof namesIn>;
  ink: string;
  quiet: string;
  faint: string;
  /** For the bars. Leave it out for none. */
  bar?: string;
};

/** Seven days, printed in one tone. */
export const Week = memo(function Week({ start, left, wide, marks, today, min, max, names, ink, quiet, faint, bar }: WeekProps) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = start + i;
    const open = day >= min && day <= max;
    const full = open && bar ? clamp(marks?.[isoOf(day)] ?? 0, 0, 1) : 0;
    const now = day === today;
    return (
      <View key={day} style={[styles.day, { left: left + i * wide, width: wide }]}>
        {full ? <View style={[styles.bar, { height: mix(...BAR, full), backgroundColor: bar }]} /> : null}
        <Text allowFontScaling={false} style={[styles.letter, now && styles.now, { color: open ? (now ? ink : quiet) : faint }]}>
          {names.letter(day)}
        </Text>
        <Text allowFontScaling={false} style={[styles.number, now && styles.now, { color: open ? ink : faint }]}>
          {names.number(day)}
        </Text>
      </View>
    );
  });
});

const styles = StyleSheet.create({
  day: { position: 'absolute', top: 0, height: HIGH, paddingTop: 12, alignItems: 'center' },
  letter: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  number: { fontSize: 24, lineHeight: 32, fontWeight: '500', letterSpacing: -0.7, includeFontPadding: false },
  now: { fontWeight: '800' },
  bar: { position: 'absolute', left: 9, right: 9, bottom: 0, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
});
