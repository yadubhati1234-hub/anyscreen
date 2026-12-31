import { type ComponentRef, type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, mix, Press, spring, springs, type, useTheme } from '../../foundation';
import { Hint, letters } from './Hint';
import { Lens } from './Lens';
import { type Suggestion, Suggestions } from './Suggestions';

export type SearchBarProps = Omit<TextInputProps, 'style' | 'value' | 'onChangeText' | 'multiline' | 'secureTextEntry' | 'onSubmitEditing'> & {
  value: string;
  onChangeText: (text: string) => void;
  /** Return was pressed. */
  onSubmit?: (text: string) => void;
  /** What can be found here: "Tools, ladders, tents". */
  placeholder: string;
  /** What a screen reader calls it. The placeholder unless you say. */
  label?: string;
  /**
   * What fits so far, best first, up to about fifty. `rank` finds them in a list you already have. Give the bar a
   * height, such as `flex: 1`, and they scroll under it.
   */
  suggestions?: readonly Suggestion[];
  /** Without it, a pick is written into the field. */
  onPick?: (item: Suggestion) => void;
  /** Shown when something was typed and `suggestions` is empty. */
  none?: ReactNode;
  cancelLabel?: string;
  /** The lens goes looking. */
  busy?: boolean;
  /** For a screen reader. */
  words?: { clear: string; found: (count: number) => string };
  haptics?: boolean;
  /** The input itself, to call `focus()` on. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
  style?: StyleProp<ViewStyle>;
};

/** A search field with its suggestions. What you have typed steps back in them, and what they would add stands out. */
export function SearchBar({
  value,
  onChangeText,
  onSubmit,
  placeholder,
  label = placeholder,
  suggestions,
  onPick,
  none,
  cancelLabel = 'Cancel',
  busy = false,
  words = ENGLISH,
  haptics = true,
  onFocus,
  onBlur,
  ref,
  style,
  ...input
}: SearchBarProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const zoom = Math.min(1.4, useWindowDimensions().fontScale);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => field.current!);

  const [width, setWidth] = useState(0);
  const [side, setSide] = useState(0);
  const [focused, setFocused] = useState(false);
  /** The text that is being taken away. */
  const [erased, setErased] = useState<string | null>(null);

  const open = useSharedValue(0);
  const full = useSharedValue(value ? 1 : 0);
  const has = value !== '';
  useEffect(() => {
    open.value = withSpring(focused ? 1 : 0, OPEN);
  }, [focused, open]);
  useEffect(() => {
    full.value = withSpring(has ? 1 : 0, springs.snap);
    if (has) setErased(null);
  }, [has, full]);

  const count = suggestions?.length;
  useEffect(() => {
    if (!focused || !has || count === undefined || busy) return;
    // Only once the typing has paused, or it would talk over every letter.
    const id = setTimeout(() => AccessibilityInfo.announceForAccessibility(words.found(count)), 700);
    return () => clearTimeout(id);
  }, [value, count, focused, busy]);

  const clear = () => {
    if (!still) setErased(value);
    onChangeText('');
  };
  const pick = (item: Suggestion) => {
    if (onPick) onPick(item);
    else onChangeText(item.text);
    field.current?.blur();
  };

  const well = useAnimatedStyle(() => ({ width: width - open.value * (side + GAP) }), [width, side]);
  /** From the lens to the end of the well. A placeholder may use the place of the cross, which isn't there yet. */
  const room = useDerivedValue(() => width - open.value * (side + GAP) - LENS - 16, [width, side]);
  const cancel = useAnimatedStyle(() => ({ transform: [{ translateX: mix(-side * 0.6, 0, open.value) }] }), [side]);
  const cross = useAnimatedStyle(() => ({
    opacity: Math.min(1, full.value * 2),
    transform: [{ rotate: `${(1 - full.value) * -90}deg` }, { scale: mix(0.4, 1, full.value) }],
  }));

  const height = Math.max(HEIGHT, HEIGHT * zoom * 0.9);
    return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={style}>
      <View style={{ height }}>
        <Animated.View
          // Shut, it can't be touched, because the well lies over it.
          aria-hidden={!focused}
          onLayout={(e) => setSide(e.nativeEvent.layout.width)}
          style={[styles.cancel, cancel]}
        >
          <Press
            accessibilityLabel={cancelLabel}
            hitSlop={8}
            onPress={() => {
              if (has) clear();
              field.current?.blur();
            }}
            style={[styles.middle, { height }]}
          >
            <Text maxFontSizeMultiplier={1.4} style={[type.label, { color: theme.ink }]}>
              {cancelLabel}
            </Text>
          </Press>
        </Animated.View>
        {width ? (
          <Animated.View style={[styles.well, { backgroundColor: theme.well }, well]}>
            <Pressable accessible={false} tabIndex={-1} onPress={() => field.current?.focus()} style={[styles.lens, { height }]}>
              <Lens open={open} busy={busy} />
            </Pressable>
            <View style={styles.words}>
              <TextInput
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                {...input}
                ref={field}
                role="searchbox"
                accessibilityLabel={label}
                value={value}
                onChangeText={onChangeText}
                onSubmitEditing={() => onSubmit?.(value)}
                placeholder={erased ? '' : placeholder}
                // Kept for screen readers. What is seen is the `Hint`, because this one can only be cut off.
                placeholderTextColor="transparent"
                cursorColor={theme.ink}
                selectionColor={theme.ink}
                caretHidden={!!erased}
                maxFontSizeMultiplier={1.4}
                onFocus={(e) => {
                  setFocused(true);
                  onFocus?.(e);
                }}
                onBlur={(e) => {
                  setFocused(false);
                  onBlur?.(e);
                }}
                style={[styles.text, WEB, { height, color: theme.ink }]}
              />
              {has || erased ? null : <Hint text={placeholder} room={room} height={height} />}
              {erased ? <Erased text={erased} height={height} color={theme.ink} onDone={() => setErased(null)} /> : null}
            </View>
            <Animated.View pointerEvents={has ? 'auto' : 'none'} aria-hidden={!has} style={cross}>
              <Press
                accessibilityLabel={words.clear}
                feel={haptics ? 'tick' : undefined}
                // Stays in the field, so that the next word can be typed at once.
                onPress={() => {
                  clear();
                  field.current?.focus();
                }}
                style={[styles.middle, { width: 48, height }]}
              >
                <Icon name="close" size={16} color={theme.quiet} weight={2.6} />
              </Press>
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
      {suggestions ? (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} style={styles.list} contentContainerStyle={styles.rows}>
          <Suggestions items={suggestions} query={value} line={ROW * zoom} feel={haptics ? 'tick' : undefined} onPick={pick} />
          {has && count === 0 && !busy ? none : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

/** The letters go from the end, as if the delete key were held down by someone in a hurry. */
function Erased({ text, height, color, onDone }: { text: string; height: number; color: string; onDone: () => void }) {
  const letters = [...text];
  const [left, setLeft] = useState(letters.length);
  useEffect(() => {
    // However much there was, it is gone in a fifth of a second.
    const each = Math.ceil(letters.length / 12);
    const id = setInterval(() => setLeft((now) => Math.max(0, now - each)), 16);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left === 0) onDone();
  }, [left]);
  return (
    <View pointerEvents="none" aria-hidden style={[styles.erased, { height }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[styles.letters, { color }]}>
        {letters.slice(0, left).join('')}
      </Text>
    </View>
  );
}

const ENGLISH = { clear: 'Clear', found: (count: number) => (count === 0 ? 'Nothing found' : count === 1 ? '1 found' : `${count} found`) };

const HEIGHT = 54;
const ROW = 52;
const LENS = 52;
/** Between the well and Cancel. */
const GAP = 14;
/** The well gives way like something with weight, and doesn't bounce against the word. */
const OPEN = spring(0.36, 0.95);
const WEB = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

const styles = StyleSheet.create({
  well: { position: 'absolute', left: 0, top: 0, bottom: 0, flexDirection: 'row', borderRadius: 18, borderCurve: 'continuous', overflow: 'hidden' },
  lens: { width: LENS, paddingLeft: 3, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  text: { ...letters, width: '100%', padding: 0, margin: 0, borderWidth: 0 },
  letters: { ...letters, lineHeight: 26 },
  erased: { position: 'absolute', left: 0, right: 0, top: 0, justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  cancel: { position: 'absolute', right: 0, top: 0 },
  // Wider than the bar, so that a lit row can reach past its words.
  list: { flexShrink: 1, marginTop: 10, marginHorizontal: -10 },
  rows: { paddingHorizontal: 10 },
});
