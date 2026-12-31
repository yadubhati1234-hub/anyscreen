import { memo, type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Press, spring, useTheme } from '../../foundation';
import type { Places, TimelineItem } from './places';

type WordsProps = {
  /** Which row it is. */
  k: number;
  item: TimelineItem;
  places: Places;
  ys: SharedValue<number[]>;
  /** How many points the line has grown beside this item. */
  extra: SharedValue<number>;
  /** It is over. */
  past: boolean;
  open: boolean;
  /** When it is, for screen readers. */
  when: string;
  /** From the bars to the words. */
  indent: number;
  scale: number;
  onPress?: (k: number) => void;
  renderDetail?: (item: TimelineItem) => ReactNode;
};

/** The title of an item, and what opens under it. */
export const Words = memo(function Words({ k, item, places, ys, extra, past, open, when, indent, scale, onPress, renderDetail }: WordsProps) {
  const { ink, quiet } = useTheme();
  const row = places.rows[k];
  const { a, b, under } = row;
  const way = item.kind === 'way';
  // A note only takes the room that is left over.
  const noted = !!item.note && (open || fitsNote(row.room, scale));
  const head = headOf(noted, scale);

  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const [tall, setTall] = useState(0);
  const shown = useSharedValue(0);
  const beside = places.y[b] - places.y[a] - under;
  useEffect(() => {
    if (open && !tall) return;
    // Only as much as is missing: beside a long bar there is room already.
    extra.value = withSpring(open ? Math.max(0, head + tall + FOOT - beside) : 0, GROW);
    shown.value = withTiming(open ? 1 : 0, { duration: open ? 220 : 120 }, (finished) => {
      if (finished && !open) scheduleOnRN(setThere, false);
    });
  }, [open, tall, head, beside, extra, shown]);

  const place = useAnimatedStyle(() => ({ transform: [{ translateY: ys.value[a] + under - LIFT }] }), [a, under]);
  const window = useAnimatedStyle(() => ({ opacity: shown.value, height: Math.max(0, ys.value[b] - ys.value[a] - under - head + LIFT) }), [a, b, under, head]);
  return (
    <Animated.View pointerEvents="box-none" style={[styles.row, place]}>
      <Press
        disabled={!onPress}
        onPress={() => onPress?.(k)}
        accessibilityLabel={[item.title, when, item.note].filter(Boolean).join(', ')}
        row={{ left: indent - 10, right: 0, top: -5, bottom: -5, borderRadius: 10 }}
        aria-expanded={renderDetail && open}
        style={[styles.head, { paddingLeft: indent, minHeight: Math.min(row.room, 44) }]}>
        <Text maxFontSizeMultiplier={LARGEST} numberOfLines={1} style={[styles.title, way && styles.way, { color: past || way ? quiet : ink }]}>
          {item.title}
        </Text>
        {noted ? (
          <Text maxFontSizeMultiplier={LARGEST} numberOfLines={1} style={[styles.note, { color: quiet }]}>
            {item.note}
          </Text>
        ) : null}
      </Press>
      {there ? (
        <Animated.View style={[styles.window, { left: indent, top: head }, window]}>
          <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={styles.detail}>
            {renderDetail?.(item)}
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});

/** Type larger than this doesn't fit beside the bars. */
export const LARGEST = 1.25;
const TITLE = 23;
const NOTE = 19;
/** How tall a title is, with a note under it or without. */
export const headOf = (noted: boolean, scale: number) => (TITLE + (noted ? NOTE : 0)) * scale;
/** Below a note there has to be more air than above it, or it seems to belong to the next title. */
export const fitsNote = (room: number, scale: number) => room >= headOf(true, scale) + 6 * scale;
/** Under the detail, before the bar ends. */
const FOOT = 14;
/** Capitals begin this far down in their line. Without it they would hang below the edge of the bar. */
const LIFT = 4;
/** Heavy, because the whole day below moves, and without a bounce, because it is a scale. */
const GROW = spring(0.46, 1);

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, top: 0 },
  head: { alignItems: 'flex-start' },
  title: { fontSize: 17, lineHeight: TITLE, fontWeight: '600', letterSpacing: -0.3 },
  way: { fontSize: 15, fontWeight: '400', letterSpacing: -0.1 },
  note: { fontSize: 14, lineHeight: NOTE },
  window: { position: 'absolute', right: 0, overflow: 'hidden' },
  detail: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: 6 },
});
