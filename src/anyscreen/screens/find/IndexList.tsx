import { useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useScrollOffset,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { alpha, mix, progress, springs, type, useHover, useInsets, useTheme } from '../../foundation';
import { type Item, ROW, shrink, THUMB, wall } from './layout';
import { ABOVE, TITLE } from './Wall';

type IndexListProps = {
  /** Everything there is. */
  all: readonly Item[];
  /** What hangs on the wall now, in order. */
  hung: readonly Item[];
  /** What fits the search, best first. */
  fit: readonly Item[];
  /** 0 when everything is on the wall, 1 when it is in the index. */
  turn: SharedValue<number>;
  /** How far the wall is scrolled. */
  y: SharedValue<number>;
  width: number;
  onOpen: (id: string) => void;
  /** All pictures are there, so the ones on the wall can be taken away. */
  onReady: () => void;
};

/** The same photographs as a list. Each one comes from its place on the wall, and goes back there. */
export function IndexList({ all, hung, fit, turn, y, width, onOpen, onReady }: IndexListProps) {
  const insets = useInsets();
  const ref = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(ref);
  const places = wall(hung, width);
  const drawn = useRef(0);
  const onDrawn = () => {
    drawn.current += 1;
    if (drawn.current === all.length) onReady();
  };
  return (
    <Animated.ScrollView
      ref={ref}
      scrollEventThrottle={1}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ height: fit.length * ROW + insets.bottom + 24 }}
    >
      {all.map((item) => (
        <Entry
          key={item.id}
          item={item}
          rank={fit.indexOf(item)}
          from={places.get(item.id)?.y}
          turn={turn}
          y={y}
          offset={offset}
          width={width}
          onOpen={onOpen}
          onDrawn={onDrawn}
        />
      ))}
    </Animated.ScrollView>
  );
}

type EntryProps = {
  item: Item;
  /** Its line in the index, or -1 if it doesn't fit. */
  rank: number;
  /** Where it hangs on the wall, unless the filter has taken it down. */
  from?: number;
  turn: SharedValue<number>;
  y: SharedValue<number>;
  offset: SharedValue<number>;
  width: number;
  onOpen: (id: string) => void;
  onDrawn: () => void;
};

function Entry({ item, rank, from, turn, y, offset, width, onOpen, onDrawn }: EntryProps) {
  const theme = useTheme();
  const height = Math.round((width * item.height) / item.width);
  const small = shrink(width, height);
  const fits = rank >= 0;
  const row = useSharedValue(Math.max(0, rank) * ROW);
  const seen = useSharedValue(fits ? 1 : 0);
  useEffect(() => {
    // One that comes back appears where it belongs, the others move over to make room.
    if (fits) row.value = seen.value < 0.05 ? rank * ROW : withSpring(rank * ROW, springs.sheet);
    seen.value = withTiming(fits ? 1 : 0, { duration: fits ? 180 : 90 });
  }, [fits, rank, row, seen]);

  const hangs = from !== undefined;
  const shown = useAnimatedStyle(() => ({ opacity: seen.value * (hangs ? 1 : turn.value) }));
  /** The top of the photograph on the wall, as this list sees it. */
  const start = useDerivedValue(() => (from === undefined ? row.value : from - y.value + offset.value));
  /** Everything about where the picture is at this moment. The words are placed by it. */
  const picture = useDerivedValue(() => ({
    x: mix(0, 24, turn.value),
    y: mix(start.value, row.value + (ROW - height * small) / 2, turn.value),
    scale: mix(hangs ? 1 : small, small, turn.value),
  }));
  const beside = 24 + THUMB.width + 16;
  // The words go round the lower corner of the picture: across while they are under it, then up along its side.
  const words = useDerivedValue(() => {
    const p = picture.value;
    const up = progress(turn.value, 0.5, 1);
    const under = mix(24, beside, progress(turn.value, 0.05, 0.6));
    const clear = p.x + width * p.scale + 12;
    return { x: Math.max(under, mix(under, clear, Math.min(1, up * 5) * (1 - progress(up, 0.8, 1)))), y: p.y + height * p.scale, up };
  });
  const pictured = useAnimatedStyle(() => ({
    transform: [{ translateX: picture.value.x }, { translateY: picture.value.y }, { scale: picture.value.scale }],
  }));
  const title = useAnimatedStyle(() => ({
    transform: [
      { translateX: words.value.x },
      { translateY: mix(words.value.y + ABOVE, row.value + 20, words.value.up) },
      { scale: mix(1, SMALL, turn.value) },
    ],
  }));
  const line = useAnimatedStyle(() => ({
    transform: [
      { translateX: words.value.x },
      { translateY: mix(words.value.y + ABOVE + TITLE.lineHeight * mix(1, SMALL, turn.value), row.value + 43, words.value.up) },
      { scale: mix(1, 15 / 17, turn.value) },
    ],
  }));
  // Has no place in the index.
  const aside = useAnimatedStyle(() => ({
    opacity: 1 - progress(turn.value, 0, 0.25),
    transform: [{ translateY: words.value.y + ABOVE + TITLE.lineHeight }],
  }));
  const target = useAnimatedStyle(() => ({ transform: [{ translateY: row.value }] }));

  const { over, hover } = useHover();
  const lit = useAnimatedStyle(() => ({ opacity: over.value }));

  const room = width - beside - 24;
  return (
    <Animated.View pointerEvents={fits ? 'box-none' : 'none'} aria-hidden={!fits} style={[styles.entry, shown]}>
      <Animated.View pointerEvents="none" style={[styles.part, { width, height }, pictured]}>
        <Image source={item.source} onLoad={onDrawn} style={{ width, height }} />
      </Animated.View>
      <Animated.Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.part, TITLE, { color: theme.ink, width: room / SMALL }, title]}>
        {item.title}
      </Animated.Text>
      <Animated.Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.part, type.body, { color: theme.quiet, width: room }, line]}>
        {item.place}
      </Animated.Text>
      <Animated.Text aria-hidden maxFontSizeMultiplier={1.2} style={[styles.aside, type.body, { color: theme.quiet }, aside]}>
        {item.aside}
      </Animated.Text>
      <Animated.View style={[styles.part, { width, height: ROW }, target]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${item.place}`}
          onPress={() => onOpen(item.id)}
          {...hover}
          style={styles.press}
        >
          <Animated.View style={[styles.press, { backgroundColor: alpha(theme.ink, theme.dark ? 0.1 : 0.05) }, lit]} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/** The title in the index against the title on the wall. */
const SMALL = 18 / TITLE.fontSize;

const styles = StyleSheet.create({
  entry: { position: 'absolute', left: 0, right: 0, top: 0 },
  part: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  aside: { position: 'absolute', right: 24, top: 0 },
  press: { flex: 1 },
});
