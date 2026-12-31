import { memo } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { tabular, type } from '../../foundation';
import { type Entry, INSET, type Sizes } from './layout';
import { type Face, Mark, markOf, Word } from './Word';

type RowsProps = {
  entries: readonly Entry[];
  sizes: Sizes;
  face: Face;
  ink: string;
  quiet: string;
  /** For what can't be chosen now. */
  off: string;
  /** The row that has the mark, and how far that is a tick. */
  chosen?: string | null;
  ticked?: SharedValue<number>;
  /** An animated style for everything but the chosen word. */
  rest?: AnimatedStyle<ViewStyle>;
  /** Without these the rows are only a picture. */
  onPress?: (at: number) => void;
  onPressIn?: (at: number) => void;
  onPressOut?: () => void;
};

/** Everything in the list, one under another. The label of each row stands where the value stands on the page. */
export const Rows = memo(function Rows({ entries, sizes, face, ink, quiet, off, chosen, ticked, rest, onPress, onPressIn, onPressOut }: RowsProps) {
  return entries.map(({ key, height, title, option }, i) => {
    if (!option) {
      return (
        <Animated.View key={key} style={[styles.title, { height }, rest]}>
          <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.small, { color: quiet }]}>
            {title}
          </Text>
        </Animated.View>
      );
    }
    const inside = (
      <Animated.View style={[styles.row, { height }, key === chosen ? null : rest]}>
        <View style={styles.words}>
          <View style={[styles.label, { height: sizes.row }]}>
            <Word text={option.label} face={face} color={option.disabled ? off : ink}>
              {key === chosen ? <Mark size={markOf(face.size)} color={ink} ticked={ticked} /> : <View style={{ width: markOf(face.size) }} />}
            </Word>
          </View>
          {option.detail ? (
            <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.small, styles.detail, { color: quiet }, rest]}>
              {option.detail}
            </Animated.Text>
          ) : null}
        </View>
        {option.aside ? (
          <Animated.Text maxFontSizeMultiplier={1.4} style={[type.small, tabular, { color: quiet }, rest]}>
            {option.aside}
          </Animated.Text>
        ) : null}
      </Animated.View>
    );
    if (!onPress) {
      return (
        <View key={key}>{inside}</View>
      );
    }
    return (
      <Pressable
        key={key}
        accessibilityRole="menuitem"
        accessibilityLabel={[option.label, option.detail, option.aside].filter(Boolean).join(', ')}
        accessibilityState={{ selected: key === chosen, disabled: !!option.disabled }}
        aria-selected={key === chosen}
        disabled={option.disabled}
        unstable_pressDelay={60}
        onPressIn={() => onPressIn?.(i)}
        onPressOut={onPressOut}
        onPress={() => onPress(i)}
      >
        {inside}
      </Pressable>
    );
  });
});

const styles = StyleSheet.create({
  // Pushed apart, not grown: on a phone a part that grows would make the list as wide as the screen.
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20, paddingHorizontal: INSET },
  words: { flexShrink: 1, alignSelf: 'stretch' },
  label: { justifyContent: 'center', alignItems: 'flex-start' },
  detail: { marginTop: -8 },
  title: { justifyContent: 'flex-end', paddingHorizontal: INSET, paddingBottom: 4 },
});
