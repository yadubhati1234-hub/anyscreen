import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, type StyleProp, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import Animated, { FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { depth, fling, Icon, play, Press, spring, springs, type, useHover, useTheme } from '../../foundation';
import { add, cut, fitting } from './words';

export type TagInputProps = {
  /** What the tags are: "Flours". */
  label: string;
  tags: readonly string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  /** Offered below, those that fit what is being written. */
  suggestions?: readonly string[];
  /** How many there may be. */
  most?: number;
  words?: { remove: (tag: string) => string; add: (tag: string) => string };
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { remove: (tag: string) => `Remove ${tag}`, add: (tag: string) => `Add ${tag}` };
const MOVE = LinearTransition.springify().duration(320).dampingRatio(0.9);
const HIGH = 40;
const PAD = 14;

/** Words that turn into things: write one, and at the comma a body closes round it where it stands. */
export function TagInput({ label, tags, onChange, placeholder, suggestions = [], most = Infinity, words = ENGLISH, haptics = true, style }: TagInputProps) {
  const theme = useTheme();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  /** The one that goes next. The first press only picks it, so nothing is lost by one press too many. */
  const [picked, setPicked] = useState<string | null>(null);
  const [twice, setTwice] = useState<{ tag: string; n: number } | null>(null);
  const full = tags.length >= most;

  const put = (more: string[], rest: string) => {
    const next = add(tags, more, most);
    if (next.twice) setTwice((t) => ({ tag: next.twice!, n: (t?.n ?? 0) + 1 }));
    if (next.tags.length > tags.length) onChange(next.tags);
    if (haptics) play(next.twice ? 'refuse' : 'notch');
    setText(rest);
  };
  const write = (now: string) => {
    setPicked(null);
    const { done, rest } = cut(now);
    if (done.length) put(done, rest);
    else setText(now.trimStart());
  };
  const remove = (tag: string) => {
    if (haptics) play('tick');
    setPicked(null);
    onChange(tags.filter((t) => t !== tag));
    AccessibilityInfo.announceForAccessibility(words.remove(tag));
  };
  const offers = full ? [] : fitting(suggestions, tags, text);
  return (
    <View style={style}>
      <Text style={[type.small, { color: theme.quiet }]}>{label}</Text>
      <Pressable accessible={false} tabIndex={-1} onPress={() => field.current?.focus()} style={[styles.box, depth(theme, 'well'), focused && { boxShadow: `inset 0px 1px 3px rgba(0,0,0,0.12), 0px 0px 0px 2px ${theme.tint}` }]}>
        {tags.map((tag) => (
          <Animated.View key={tag} layout={MOVE} exiting={FadeOut.duration(110)}>
            <Tag tag={tag} picked={picked === tag} shake={twice?.tag === tag ? twice.n : 0} label={words.remove(tag)} onPress={() => (picked === tag ? remove(tag) : setPicked(tag))} onGone={() => remove(tag)} />
          </Animated.View>
        ))}
        {full ? null : (
          <Animated.View layout={MOVE} style={styles.writing}>
            {/* As wide as the text, so that a word that no longer fits goes to the next row before it is finished. */}
            <Text aria-hidden numberOfLines={1} style={[type.label, styles.measure]}>{text || placeholder || ' '}</Text>
            <TextInput
              ref={field}
              accessibilityLabel={label}
              accessibilityHint={tags.join(', ')}
              value={text}
              onChangeText={write}
              onSubmitEditing={() => text.trim() && put([text.trim()], '')}
              onKeyPress={(e) => {
                if (e.nativeEvent.key !== 'Backspace' || text || !tags.length) return;
                const last = tags[tags.length - 1];
                if (picked === last) remove(last);
                else setPicked(last);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                setPicked(null);
                if (text.trim()) put([text.trim()], '');
              }}
              placeholder={placeholder}
              placeholderTextColor={theme.quiet}
              cursorColor={theme.slab}
              selectionColor={theme.slab}
              submitBehavior="submit"
              returnKeyType="done"
              autoCorrect={false}
              style={[type.label, styles.input, { color: theme.ink }, WEB]}
            />
          </Animated.View>
        )}
      </Pressable>
      {offers.length ? (
        <View style={styles.offers}>
          {offers.map((o) => (
            <Animated.View key={o} layout={MOVE} exiting={FadeOut.duration(90)}>
              <Press accessibilityLabel={words.add(o)} onPress={() => put([o], '')} style={[styles.offer, { backgroundColor: theme.wash }]}>
                <Icon name="plus" size={14} weight={2.4} color={theme.tint} />
                <Text style={[type.label, { color: theme.tint }]}>{o}</Text>
              </Press>
            </Animated.View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type TagProps = { tag: string; picked: boolean; shake: number; label: string; onPress: () => void; onGone: () => void };

function Tag({ tag, picked, shake, label, onPress, onGone }: TagProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const [solid, onSolid] = [theme.slab, theme.onSlab];
  // The word stays where it was written. Only its body comes, from the middle outwards.
  const born = useSharedValue(0);
  const lit = useSharedValue(0);
  const x = useSharedValue(0);
  useEffect(() => {
    born.value = withSpring(1, spring(0.36, 0.68));
  }, [born]);
  useEffect(() => {
    lit.value = picked ? withSpring(1, springs.snap) : withTiming(0, { duration: 140 });
  }, [picked, lit]);
  useEffect(() => {
    if (shake && !still) x.value = fling(0, { ...spring(0.22, 0.26), velocity: 260 });
  }, [shake, still, x]);
  const { over, hover } = useHover();
  const near = useAnimatedStyle(() => ({ opacity: 0.07 * over.value }));
  const body = useAnimatedStyle(() => ({ opacity: Math.min(1, born.value * 3), transform: [{ scaleX: 0.55 + 0.45 * born.value }, { scaleY: Math.max(0.05, born.value) }] }));
  const ink = useAnimatedStyle(() => ({ opacity: lit.value, transform: [{ scale: 0.8 + 0.2 * lit.value }] }));
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const cross = useAnimatedStyle(() => ({ width: 20 * lit.value, opacity: lit.value }));
  return (
    <Animated.View style={move}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onAccessibilityTap={onGone} onPress={onPress} {...hover} hitSlop={{ top: 4, bottom: 4 }} style={styles.tag}>
        <Animated.View style={[styles.body, depth(theme, 'key'), body]} />
        <Animated.View style={[styles.body, { backgroundColor: theme.ink }, near]} />
        <Animated.View style={[styles.body, { backgroundColor: solid }, ink]} />
        <Text numberOfLines={1} style={[type.label, { color: picked ? onSolid : theme.ink }]}>{tag}</Text>
        <Animated.View style={[styles.cross, cross]}>
          <Icon name="close" size={14} color={onSolid} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const WEB = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

const styles = StyleSheet.create({
  box: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 10, marginTop: 10, borderRadius: 22, borderCurve: 'continuous' },
  tag: { height: HIGH, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center' },
  body: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: HIGH / 2 },
  cross: { overflow: 'hidden', alignItems: 'flex-end' },
  writing: { height: HIGH, minWidth: 80, maxWidth: '100%', justifyContent: 'center' },
  measure: { opacity: 0, paddingLeft: PAD, paddingRight: PAD + 6 },
  input: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingVertical: 0, paddingLeft: PAD, paddingRight: 0, borderWidth: 0, backgroundColor: 'transparent' },
  offers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  offer: { height: HIGH, paddingHorizontal: PAD, borderRadius: HIGH / 2, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
