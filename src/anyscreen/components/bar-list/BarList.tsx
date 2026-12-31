import { useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { ltr, Press, spring, tabular, useSteps, useTheme } from '../../foundation';

export type Bar = { id: string; name: string; value: number };

export type BarListProps = {
  /** What is counted: "Words looked up today". */
  label: string;
  /** In any order. The largest comes to the top. */
  bars: readonly Bar[];
  selected?: string;
  onSelect?: (id: string) => void;
  format?: (value: number) => string;
  /** The value of a bar that is as long as the list is wide. Left out, it is the largest one. */
  max?: number;
  width: number;
  /** Height of a bar, and the space between two. */
  row?: number;
  gap?: number;
  /** Where the names begin. The bars themselves come out of the edge. */
  inset?: number;
  style?: StyleProp<ViewStyle>;
};

/** Rows change places like people on a stair: at one speed, without a bounce. */
const PASS = spring(0.55, 0.95);
/** The longest bar ends this far from the other edge. */
const SHORT = 10;
/** How long a bar that has dropped out stays to run back to nothing. */
const LEAVE = 500;

/** Bars from the largest to the smallest with their names on them. New values send every row to its new place. */
export function BarList({ label, bars, selected, onSelect, format = String, max, width, row = 48, gap = 6, inset = 24, style }: BarListProps) {
  const sorted = [...bars].sort((a, b) => b.value - a.value);
  const whole = max ?? sorted[0]?.value ?? 1;

  // Those that are no longer among them run back to nothing at the foot, and are then gone.
  const before = useRef<readonly Bar[]>(bars);
  const [leaving, setLeaving] = useState<Bar[]>([]);
  if (before.current !== bars) {
    const gone = before.current.filter((b) => !bars.some((now) => now.id === b.id));
    before.current = bars;
    setLeaving(gone);
  }
  useEffect(() => {
    if (!leaving.length) return;
    const timer = setTimeout(() => setLeaving([]), LEAVE);
    return () => clearTimeout(timer);
  }, [leaving]);

  // At first everything is in its place. Later a new row comes in through the foot.
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
  }, []);

  const foot = sorted.length;
  const rows = [...sorted.map((bar, place) => ({ bar, place, here: true })), ...leaving.filter((b) => !bars.some((now) => now.id === b.id)).map((bar) => ({ bar, place: foot, here: false }))];
  return (
    <View accessibilityLabel={label} accessibilityRole="list" style={[{ width, height: foot * (row + gap) - gap }, ltr, styles.root, style]}>
      {rows
        // In one fixed order, so that a row keeps its view when its place changes.
        .sort((a, b) => a.bar.id.localeCompare(b.bar.id))
        .map(({ bar, place, here }) => (
          <Row
            key={bar.id}
            name={bar.name}
            text={format(bar.value)}
            share={here ? Math.min(1, bar.value / whole) : 0}
            top={place * (row + gap)}
            from={open.current ? foot * (row + gap) : null}
            above={foot - place}
            here={here}
            selected={bar.id === selected}
            onPress={onSelect && here ? () => onSelect(bar.id) : undefined}
            {...{ width, row, inset }}
          />
        ))}
    </View>
  );
}

type RowProps = {
  name: string;
  text: string;
  /** Length of the bar, as a share of the width. */
  share: number;
  top: number;
  /** Where a row that is new comes from, or null when it was there from the start. */
  from: number | null;
  /** A row on its way up passes over the others. */
  above: number;
  here: boolean;
  selected: boolean;
  onPress?: () => void;
  width: number;
  row: number;
  inset: number;
};

function Row({ name, text, share, top, from, above, here, selected, onPress, width, row, inset }: RowProps) {
  const theme = useTheme();
  const steps = useSteps(5);
  const step = selected ? steps[0] : steps[theme.dark ? 3 : 4];
  const y = useSharedValue(from ?? top);
  const long = useSharedValue(from === null ? share : 0);
  useEffect(() => {
    y.value = withSpring(top, PASS);
  }, [top, y]);
  useEffect(() => {
    long.value = withSpring(share, PASS);
  }, [share, long]);
  const spot = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  // The bar is a window that is pushed along, with the same words in another tone behind it.
  const hidden = useDerivedValue(() => width - long.value * (width - SHORT));
  const window = useAnimatedStyle(() => ({ transform: [{ translateX: -hidden.value }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: hidden.value }] }));
  const words = (ink: string) => (
    <View style={[styles.words, { width, height: row, paddingHorizontal: inset }]}>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.name, { color: ink, fontWeight: selected ? '700' : '600' }]}>{name}</Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.value, tabular, { color: ink, fontWeight: selected ? '700' : '500' }]}>{text}</Text>
    </View>
  );
  return (
    <Animated.View style={[styles.row, { zIndex: above, backgroundColor: theme.ground }, spot]}>
      <Press onPress={onPress} disabled={!onPress} accessibilityLabel={`${name}, ${text}`} accessibilityState={{ selected }} aria-selected={selected} aria-hidden={!here} style={{ width, height: row }}>
        {words(theme.ink)}
        <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.window, { backgroundColor: step.fill }, window]}>
          <Animated.View style={still}>{words(step.ink)}</Animated.View>
        </Animated.View>
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', userSelect: 'none' },
  row: { position: 'absolute', left: 0, top: 0 },
  window: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderTopRightRadius: 14, borderBottomRightRadius: 14, borderCurve: 'continuous' },
  words: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  name: { flexShrink: 1, fontSize: 20, lineHeight: 28, letterSpacing: -0.4 },
  value: { fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
});
