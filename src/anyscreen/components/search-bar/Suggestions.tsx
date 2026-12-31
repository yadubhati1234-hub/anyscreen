import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Feel, Press, springs, tabular, type, useTheme } from '../../foundation';
import { partsOf } from './match';

export type Suggestion = {
  key: string;
  text: string;
  /** A word or number at the end of the row: where it is, what it costs. */
  aside?: string;
};

type SuggestionsProps = {
  items: readonly Suggestion[];
  query: string;
  line: number;
  feel?: Feel;
  onPick: (item: Suggestion) => void;
};

type Shown = { item: Suggestion; at: number; leaving: boolean };

/** Rows that keep their identity: what still fits moves up into place, the rest goes at once. */
export function Suggestions({ items, query, line, feel, onPick }: SuggestionsProps) {
  const [shown, setShown] = useState<{ from: readonly Suggestion[]; rows: Shown[] }>(() => ({ from: items, rows: lay(items) }));
  if (shown.from !== items) {
    const keys = new Set(items.map((item) => item.key));
    const gone = shown.rows.filter((row) => !keys.has(row.item.key)).map((row) => ({ ...row, leaving: true }));
    setShown({ from: items, rows: [...gone, ...lay(items)] });
  }
  const [first] = useState(items);

  return (
    <View style={{ height: items.length * line }}>
      {shown.rows.map(({ item, at, leaving }) => (
        <Row
          key={item.key}
          item={item}
          at={at}
          line={line}
          query={query}
          leaving={leaving}
          still={first === items}
          feel={feel}
          onPick={onPick}
          onGone={(key) => setShown((now) => ({ ...now, rows: now.rows.filter((row) => row.item.key !== key || !row.leaving) }))}
        />
      ))}
    </View>
  );
}

const lay = (items: readonly Suggestion[]): Shown[] => items.map((item, at) => ({ item, at, leaving: false }));

type RowProps = {
  item: Suggestion;
  at: number;
  line: number;
  query: string;
  leaving: boolean;
  /** It was there from the start, so it doesn't arrive. */
  still: boolean;
  feel?: Feel;
  onPick: (item: Suggestion) => void;
  onGone: (key: string) => void;
};

const Row = memo(
  function Row({ item, at, line, query, leaving, still, feel, onPick, onGone }: RowProps) {
    const theme = useTheme();
    const y = useSharedValue(at * line);
    const seen = useSharedValue(still ? 1 : 0);
    useEffect(() => {
      if (leaving) return;
      const to = at * line;
      // From far below nobody has seen it, and a long way would leave the list empty until it arrives.
      if (y.value > to + FAR * line && y.value > SEEN * line) {
        y.value = to + FAR * line;
        seen.value = 0;
        seen.value = withDelay(70, withTiming(1, { duration: 130 }));
      }
      y.value = withSpring(to, springs.snap);
    }, [at, line, leaving, y, seen]);
    useEffect(() => {
      // Room is made first, then a new row shows.
      seen.value = leaving
        ? withTiming(0, { duration: 70 }, (done) => {
            if (done) scheduleOnRN(onGone, item.key);
          })
        : withDelay(seen.value === 1 ? 0 : 70, withTiming(1, { duration: 130 }));
    }, [leaving, seen]);
    // What leaves goes as it was.
    const said = useRef(query);
    if (!leaving) said.current = query;
    const style = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateY: y.value }] }));

    return (
      <Animated.View pointerEvents={leaving ? 'none' : 'auto'} aria-hidden={leaving} style={[styles.row, style]}>
        <Press row={LIT} accessibilityLabel={item.aside ? `${item.text}, ${item.aside}` : item.text} feel={feel} onPress={() => onPick(item)} style={[styles.press, { height: line }]}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.heading, styles.text, { color: theme.ink }]}>
            {partsOf(item.text, said.current).map((part, i) => (
              <Text key={i} style={part.typed ? { color: theme.quiet, fontWeight: '400' } : null}>
                {part.text}
              </Text>
            ))}
          </Text>
          {item.aside ? (
            <Text maxFontSizeMultiplier={1.4} style={[type.small, tabular, { color: theme.quiet }]}>
              {item.aside}
            </Text>
          ) : null}
        </Press>
      </Animated.View>
    );
  },
  (a, b) => a.item === b.item && a.at === b.at && a.line === b.line && a.leaving === b.leaving && a.onPick === b.onPick && (a.query === b.query || b.leaving),
);

/** Rows a match travels at most when it comes from below the screen, and how many fit on one. */
const FAR = 2;
const LIT = { left: -10, right: -10, top: 2, bottom: 2, borderRadius: 12 };
const SEEN = 9;

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, top: 0 },
  press: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  text: { flex: 1, lineHeight: 28, includeFontPadding: false },
});
