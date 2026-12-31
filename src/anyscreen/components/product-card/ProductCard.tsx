import { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, type ImageSourcePropType, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, play, Press, Roll, spring, springs, tabular, type, useHover, useTheme } from '../../foundation';

export type ProductCardProps = {
  name: string;
  /** As it is written: "£48". */
  price: string;
  /** The price before, struck out. */
  was?: string;
  /** One quiet line: size, colour, how many are left. */
  note?: string;
  photo: ImageSourcePropType;
  /** Width by height of the photo's window. */
  ratio?: number;
  /** How many are in the bag. */
  count: number;
  onCount: (count: number) => void;
  /** How many there are. At that number there is no more plus. */
  stock?: number;
  /** Opens the product. */
  onPress?: () => void;
  words?: { add: (name: string) => string; less: string; more: string; sold: string; inBag: (count: number) => string };
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { add: (name: string) => `Add ${name}`, less: 'One less', more: 'One more', sold: 'Sold', inBag: (n: number) => `${n} in the bag` };
const HIGH = 40;
const WIDE = 116;
const OPEN = spring(0.4, 0.76);

/** Something to buy: its photo, what it costs, and a plus that opens into a counter once there is one in the bag. */
export function ProductCard({ name, price, was, note, photo, ratio = 0.8, count, onCount, stock = Infinity, onPress, words = ENGLISH, haptics = true, style }: ProductCardProps) {
  const theme = useTheme();
  const sold = stock <= 0;
  const down = useSharedValue(0);
  const { over, hover } = useHover();
  // Under a mouse the photo comes a little closer, and under a finger a little more.
  const zoom = useAnimatedStyle(() => ({ transform: [{ scale: 1.001 + 0.025 * over.value + 0.02 * down.value }] }));
  return (
    <View style={style}>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[name, sold ? words.sold : price, note].filter(Boolean).join(', ')}
          disabled={!onPress}
          onPress={onPress}
          {...hover}
          onPressIn={() => {
            down.value = withSpring(1, springs.settle);
          }}
          onPressOut={() => {
            down.value = withSpring(0, springs.settle);
          }}
          style={[styles.window, { aspectRatio: ratio, backgroundColor: theme.well }]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
            <Image source={photo} resizeMode="cover" style={[styles.photo, { opacity: sold ? 0.45 : 1 }]} />
          </Animated.View>
        </Pressable>
        {sold ? null : (
          <View pointerEvents="box-none" style={styles.corner}>
            <Counter name={name} count={count} stock={stock} onCount={onCount} words={words} haptics={haptics} />
          </View>
        )}
      </View>
      <View style={styles.words}>
        <Text numberOfLines={2} style={[type.label, { color: sold ? theme.quiet : theme.ink }]}>{name}</Text>
        <View style={styles.row}>
          <Text style={[type.smallLabel, tabular, { color: sold ? theme.quiet : theme.ink }]}>{sold ? words.sold : price}</Text>
          {was && !sold ? <Text style={[type.small, tabular, styles.was, { color: theme.quiet }]}>{was}</Text> : null}
        </View>
        {note ? <Text numberOfLines={1} style={[type.caption, { color: theme.quiet }]}>{note}</Text> : null}
      </View>
    </View>
  );
}

type CounterProps = Pick<ProductCardProps, 'name' | 'count' | 'onCount'> & { stock: number; words: NonNullable<ProductCardProps['words']>; haptics: boolean };

function Counter({ name, count, stock, onCount, words, haptics }: CounterProps) {
  const theme = useTheme();
  const open = count > 0;
  // While it closes the last number stays, so that no 0 is seen.
  const [last, setLast] = useState(count || 1);
  if (count && count !== last) setLast(count);

  const { over, hover } = useHover();
  const t = useSharedValue(open ? 1 : 0);
  const bump = useSharedValue(0);
  useEffect(() => {
    t.value = withSpring(open ? 1 : 0, OPEN);
  }, [open, t]);
  // A white key on the photo, and the theme's colour once something is in the bag.
  const [bare, taken] = [theme.dark ? theme.press : '#ffffff', theme.slab];
  const body = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [bare, taken]), width: HIGH + (WIDE - HIGH) * t.value, transform: [{ scale: 1 + 0.06 * bump.value + 0.07 * over.value * (1 - t.value) }] }));
  const rest = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value * 2 - 0.8)) }));
  const go = (n: number) => {
    if (haptics) play(n > count ? 'notch' : 'tick');
    bump.value = 1;
    bump.value = withSpring(0, springs.pop);
    AccessibilityInfo.announceForAccessibility(words.inBag(n));
    onCount(n);
  };
  const full = count >= stock;
  return (
    <Animated.View {...hover} style={[styles.counter, body]}>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} aria-hidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} style={[styles.rest, rest]}>
        <Press accessibilityLabel={`${words.less}, ${name}`} onPress={() => go(count - 1)} style={styles.key}>
          <Icon name="minus" size={18} color={theme.onSlab} />
        </Press>
        <View style={styles.number}>
          <Roll text={String(last)} value={last} size={17} weight="700" color={theme.onSlab} align="center" style={{ width: WIDE - 2 * HIGH }} />
        </View>
      </Animated.View>
      <Press accessibilityLabel={open ? `${words.more}, ${name}` : words.add(name)} disabled={full} onPress={() => go(count + 1)} hitSlop={4} style={[styles.key, styles.plus, { opacity: full ? 0.35 : 1 }]}>
        <Icon name="plus" size={19} weight={2.3} color={open ? theme.onSlab : theme.ink} />
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { width: '100%', borderRadius: 22, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  corner: { position: 'absolute', left: 10, right: 10, bottom: 10, alignItems: 'flex-end' },
  counter: { height: HIGH, borderRadius: HIGH / 2, boxShadow: '0px 2px 8px rgba(0,0,0,0.18)' },
  rest: { position: 'absolute', right: HIGH, top: 0, width: WIDE - HIGH, height: HIGH, flexDirection: 'row' },
  key: { width: HIGH, height: HIGH, alignItems: 'center', justifyContent: 'center' },
  plus: { position: 'absolute', right: 0, top: 0 },
  number: { justifyContent: 'center' },
  words: { paddingTop: 12, paddingHorizontal: 4, gap: 3 },
  row: { flexDirection: 'row', gap: 8 },
  was: { textDecorationLine: 'line-through' },
});
