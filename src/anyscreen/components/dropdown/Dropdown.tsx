import { useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, type HostInstance, Platform, Pressable, type StyleProp, StyleSheet, type TextStyle, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Box, Overlay, play, useMeasure, useTheme } from '../../foundation';
import { type Finger, List } from './List';
import { flatten, type Group, type Option, sizesOf } from './layout';
import { type Face, Mark, markOf, Word } from './Word';

export type DropdownProps = {
  /** Options, or groups of them: `{ title, options }`. */
  options: readonly (Option | Group)[];
  selected: string | null;
  onSelect: (value: string) => void;
  /** What is being chosen, for a screen reader: "Day of the week". */
  label: string;
  /** Stands there until something is chosen: "a day". */
  placeholder?: string;
  /** A field at the top that narrows the list. For more than about twenty options. Its placeholder, if you give it words. */
  searchable?: boolean | string;
  /** Shown when the search fits nothing. */
  none?: string;
  /** Of the type, on the page and in the list. As large as the sentence it is in. */
  size?: number;
  weight?: TextStyle['fontWeight'];
  disabled?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A value in a sentence or a form. The list opens around it, and the word you choose goes back into its place. */
export function Dropdown({
  options,
  selected,
  onSelect,
  label,
  placeholder = '',
  searchable = false,
  none = 'Nothing by that name',
  size = 22,
  weight = '600',
  disabled = false,
  haptics = true,
  style,
}: DropdownProps) {
  const theme = useTheme();
  const measure = useMeasure();
  const zoom = Math.min(1.4, useWindowDimensions().fontScale);
  const face = useMemo<Face>(() => ({ size, weight }), [size, weight]);
  const sizes = useMemo(() => sizesOf(size, zoom), [size, zoom]);
  const word = useRef<HostInstance>(null);
  const [home, setHome] = useState<Box | null>(null);

  const finger = useSharedValue<Finger | null>(null);
  const away = useSharedValue(0);
  const origin = useSharedValue({ x: 0, y: 0 });

  const open = () => {
    if (home || disabled) return;
    measure(word, (box) => {
      origin.value = { x: box.x, y: box.y };
      setHome(box);
    });
  };
  const hold = () => {
    if (haptics) play('grab');
    open();
  };
  // Held for a moment it opens under the finger, which can then slide to a row and let go. A tap opens it as well.
  const press = usePanGesture({
    enabled: !disabled,
    activateAfterLongPress: 180,
    onActivate: () => scheduleOnRN(hold),
    onUpdate: (e) => {
      if (origin.value.x || origin.value.y) finger.value = { x: origin.value.x + e.x, y: origin.value.y + e.y, down: true };
    },
    onDeactivate: (e) => {
      const last = finger.value;
      if (last) finger.value = e.canceled ? null : { ...last, down: false };
    },
  });
  const here = useAnimatedStyle(() => ({ opacity: 1 - away.value }));

  const said = flatten(options).find((one) => one.value === selected)?.label;
  const colour = disabled ? theme.faint : theme.ink;
  const shown = (
    <Word text={said ?? placeholder} face={face} color={said || disabled ? colour : theme.quiet}>
      <Mark size={markOf(size)} color={colour} />
    </Word>
  );
  return (
    <>
      {/* Takes its place as the parent wants it. If that is the whole width, the word in it still only has its own. */}
      <View style={[styles.place, style]}>
        <GestureDetector gesture={press}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={{ text: said ?? placeholder }}
            accessibilityState={{ expanded: !!home, disabled }}
            aria-expanded={!!home}
            aria-haspopup="menu"
            disabled={disabled}
            hitSlop={Math.max(0, (44 - size * 1.2) / 2)}
            onPress={open}
            style={styles.word}
          >
            <Animated.View ref={word} collapsable={false} style={here}>
              {shown}
            </Animated.View>
          </Pressable>
        </GestureDetector>
      </View>
      {home ? (
        <Overlay modal>
          <List
            options={options}
            selected={selected}
            face={face}
            sizes={sizes}
            search={searchable ? (searchable === true ? 'Search' : searchable) : undefined}
            none={none}
            haptics={haptics}
            home={home}
            findHome={(done) => measure(word, done)}
            finger={finger}
            away={away}
            onChoose={(value) => {
              if (haptics) play('land');
              onSelect(value);
            }}
            onGone={() => {
              away.value = 0;
              finger.value = null;
              origin.value = { x: 0, y: 0 };
              setHome(null);
              if (Platform.OS !== 'web' && word.current) AccessibilityInfo.sendAccessibilityEvent(word.current, 'focus');
            }}
            ghost={<View style={styles.word}>{shown}</View>}
          />
        </Overlay>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  place: { maxWidth: '100%', pointerEvents: 'box-none' },
  word: { alignSelf: 'flex-start', maxWidth: '100%', userSelect: 'none' },
});
