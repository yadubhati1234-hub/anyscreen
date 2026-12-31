import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { isDark, play, spring, tabular, type, useHover, useStill, useTheme } from '../../foundation';
import { piecesOf, type Range, stretch } from './range';

export type TimeSlot = {
  /** As it is written: "9:30". */
  time: string;
  /** Somebody else has it. */
  taken?: boolean;
};

export type TimeSlotsProps = {
  slots: readonly TimeSlot[];
  /** The first and last chosen slot, counted from 0. The same number twice is one slot. */
  value: Range | null;
  onChange: (value: Range | null) => void;
  /** How many slots in a row one person may take. More than one, and they can be chosen by holding and sliding. */
  most?: number;
  columns?: number;
  /** What they are for: "Tuesday morning". */
  label: string;
  takenLabel?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const HIGH = 52;
const GAP = 8;
const GO = spring(0.32, 0.84);

/** The times that are still free. Tap one, or hold and slide on for as long as you need. */
export function TimeSlots({ slots, value, onChange, most = 1, columns = 4, label, takenLabel = 'taken', haptics = true, style }: TimeSlotsProps) {
  const [width, setWidth] = useState(0);
  const cell = (width - GAP * (columns - 1)) / columns;
  const rows = Math.ceil(slots.length / columns);
  const free = slots.map((s) => !s.taken);

  const held = useRef(false);
  /** Lifting the finger after a slide is also a press on the slot it began on. That one doesn't count. */
  const slid = useRef(false);
  const start = useRef(-1);
  const last = useRef(-1);
  const still = useStill(() => held.current);
  const indexAt = (x: number, y: number) => {
    const column = Math.min(columns - 1, Math.max(0, Math.floor(x / (cell + GAP))));
    const row = Math.min(rows - 1, Math.max(0, Math.floor(y / (HIGH + GAP))));
    return Math.min(slots.length - 1, row * columns + column);
  };
  const choose = (next: Range | null, feel: 'tick' | 'notch') => {
    if (next?.from === value?.from && next?.to === value?.to) return;
    if (haptics) play(feel);
    onChange(next);
  };
  const begin = (x: number, y: number) => {
    const i = indexAt(x, y);
    if (!free[i]) return;
    held.current = true;
    slid.current = true;
    start.current = i;
    last.current = i;
    if (haptics) play('grab');
    onChange({ from: i, to: i });
  };
  const slide = (x: number, y: number) => {
    const i = indexAt(x, y);
    if (!held.current || i === last.current) return;
    last.current = i;
    choose(stretch(free, start.current, i, most), 'tick');
  };
  const end = () => {
    held.current = false;
  };
  const pan = usePanGesture({
    enabled: most > 1,
    activateAfterLongPress: 220,
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: (e) => scheduleOnRN(begin, e.x, e.y),
    onUpdate: (e) => scheduleOnRN(slide, e.x, e.y),
    onFinalize: () => scheduleOnRN(end),
  });

  const pieces = value ? piecesOf(value, columns, rows) : Array.from({ length: rows }, () => null);
  return (
    <GestureDetector gesture={pan}>
      <View ref={still} accessibilityLabel={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ height: rows * (HIGH + GAP) - GAP }, style]}>
        {width
          ? pieces.map((piece, row) => <Piece key={row} piece={piece} row={row} cell={cell} />)
          : null}
        {width
          ? slots.map((slot, i) => {
              const on = !!value && i >= value.from && i <= value.to;
              return (
                <Cell
                  key={slot.time}
                  accessibilityRole="button"
                  accessibilityLabel={slot.taken ? `${slot.time}, ${takenLabel}` : slot.time}
                  accessibilityState={{ disabled: !!slot.taken, selected: on }}
                  aria-pressed={on}
                  disabled={slot.taken}
                  onPressIn={() => {
                    slid.current = held.current;
                  }}
                  onPress={() => slid.current || choose(on && value.from === value.to ? null : { from: i, to: i }, 'notch')}
                  style={[styles.slot, { left: (i % columns) * (cell + GAP), top: Math.floor(i / columns) * (HIGH + GAP), width: cell }]}
                >
                  {(over) => <Slot time={slot.time} on={on} taken={!!slot.taken} over={over} />}
                </Cell>
              );
            })
          : null}
      </View>
    </GestureDetector>
  );
}

/** A slot as a key, which knows when a mouse is over it. */
function Cell({ children, ...rest }: Omit<PressableProps, 'children'> & { children: (over: SharedValue<number>) => ReactNode }) {
  const { over, hover } = useHover();
  return (
    <Pressable {...rest} {...(rest.disabled ? null : hover)}>
      {children(over)}
    </Pressable>
  );
}

function Slot({ time, on, taken, over }: { time: string; on: boolean; taken: boolean; over: SharedValue<number> }) {
  const theme = useTheme();
  const hidden = theme.dark && isDark(theme.gloss);
  const onSolid = hidden ? theme.onSlab : theme.onGloss;
  const lit = useAnimatedStyle(() => ({ opacity: over.value }));
  return (
    <>
      {taken ? null : <View style={[StyleSheet.absoluteFill, styles.free, { borderColor: theme.line, opacity: on ? 0 : 1 }]} />}
      {taken || on ? null : <Animated.View style={[StyleSheet.absoluteFill, styles.free, { borderColor: theme.slab, backgroundColor: theme.wash }, lit]} />}
      <View>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.25} style={[type.label, tabular, { color: on ? onSolid : taken ? theme.faint : theme.ink }]}>{time}</Text>
        {taken ? <View style={[styles.struck, { backgroundColor: theme.faint }]} /> : null}
      </View>
    </>
  );
}

type PieceProps = { piece: { left: number; right: number } | null; row: number; cell: number };

/** The body behind the chosen slots of one row. It goes to where it is needed. */
function Piece({ piece, row, cell }: PieceProps) {
  const theme = useTheme();
  const hidden = theme.dark && isDark(theme.gloss);
  const solid = hidden ? theme.slab : theme.gloss;
  const at = (n: number) => n * (cell + GAP);
  const left = useSharedValue(piece ? at(piece.left) : 0);
  const right = useSharedValue(piece ? at(piece.right) + cell : 0);
  const seen = useSharedValue(piece ? 1 : 0);
  const was = useRef(!!piece);
  const [l, r] = piece ? [at(piece.left), at(piece.right) + cell] : [null, null];
  useEffect(() => {
    if (l === null || r === null) {
      seen.value = withTiming(0, { duration: 110 });
    } else if (!was.current) {
      left.value = l + cell * 0.12;
      right.value = Math.min(r, l + cell) - cell * 0.12;
      left.value = withSpring(l, GO);
      right.value = withSpring(r, GO);
      seen.value = withSpring(1, GO);
    } else {
      left.value = withSpring(l, GO);
      right.value = withSpring(r, GO);
      seen.value = withSpring(1, GO);
    }
    was.current = l !== null;
  }, [l, r, cell, left, right, seen]);
  const style = useAnimatedStyle(() => ({
    left: left.value,
    width: Math.max(0, right.value - left.value),
    opacity: Math.min(1, Math.max(0, seen.value * 2)),
    transform: [{ scaleY: 0.7 + 0.3 * seen.value }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.piece, { top: row * (HIGH + GAP), backgroundColor: solid }, style]} />;
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', height: HIGH, alignItems: 'center', justifyContent: 'center' },
  free: { borderWidth: 1.5, borderRadius: 16 },
  struck: { position: 'absolute', left: -3, right: -3, top: '50%', height: 1.5 },
  piece: { position: 'absolute', height: HIGH, borderRadius: 16 },
});
