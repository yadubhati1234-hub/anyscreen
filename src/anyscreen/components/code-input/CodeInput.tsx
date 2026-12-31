import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, TextInput, View, type ViewStyle } from 'react-native';

import { ltr, play } from '../../foundation';
import { read, RUN, shared, type Phase } from './code';
import { Field } from './Field';

export type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called with a full code. Answer whether it is right, now or later. If the promise rejects, the code counts as wrong. */
  onComplete: (code: string) => Promise<boolean> | boolean;
  /** Read out by VoiceOver and TalkBack, for example "Code from the text message". */
  label: string;
  /** Read out when the code was wrong. */
  wrongLabel?: string;
  length?: number;
  /** As a hex value. The bar the cells turn into when the code is right. The theme's `slab` unless you say. */
  color?: string;
  autoFocus?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * The digits from a text message.
 *
 * What the person types into is an ordinary, invisible text field lying over the drawing, so the phone's own
 * suggestion, paste and screen readers all work the way they do anywhere else.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  label,
  wrongLabel = 'That code is wrong. Try again.',
  length = 6,
  color,
  autoFocus = false,
  haptics = true,
  style,
}: CodeInputProps) {
  const [full, setFull] = useState(0);
  const [focused, setFocused] = useState(false);
  const [phase, setPhase] = useState<Phase>('typing');
  const [misses, setMisses] = useState(0);
  const [shown, setShown] = useState({ value, before: '' });
  if (shown.value !== value) setShown({ value, before: shown.value });
  const attempt = useRef(0);
  /** What the field itself has written, to know a code that the app has put in. */
  const own = useRef(value);

  const check = async (code: string, wait: number) => {
    const mine = ++attempt.current;
    setPhase('checking');
    // The last digit is seen to land before anything is said about it.
    const [right] = await Promise.all([Promise.resolve(onComplete(code)).catch(() => false), new Promise((r) => setTimeout(r, wait))]);
    if (mine !== attempt.current) return;
    setPhase(right ? 'right' : 'typing');
    if (right) return;
    own.current = '';
    setMisses((n) => n + 1);
    if (haptics) play('refuse');
    AccessibilityInfo.announceForAccessibility(wrongLabel);
    onChange('');
  };

  const enter = (text: string) => {
    const next = read(text, value, length);
    if (next === value) return;
    // Anything typed while a code is being checked takes that code back.
    attempt.current++;
    setPhase('typing');
    own.current = next;
    onChange(next);
    if (next.length === length) check(next, next.length - shared(next, value) > 1 ? RUN + LANDS : LANDS);
  };

  // A code can come from the app as well: from a link, or a key next to a message.
  useEffect(() => {
    if (value === own.current) return;
    own.current = value;
    if (value.length === length) check(value, RUN + LANDS);
  });

  if (phase === 'right' && value.length < length) setPhase('typing');

  const height = Math.min(74, Math.round(((full - (length - 1) * 8) / length) * 1.26));
  return (
    <View
      onLayout={(e) => setFull(e.nativeEvent.layout.width)}
      style={[{ height: full ? height : undefined, minHeight: 44 }, ltr, style]}
    >
      {full ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Field {...{ full, height, length, value, phase, misses, focused, color, haptics }} before={shown.before} />
        </View>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        aria-disabled={phase === 'right'}
        value={value}
        onChangeText={enter}
        editable={phase !== 'right'}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // A tap would otherwise put the invisible caret between two digits.
        selection={{ start: value.length, end: value.length }}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        caretHidden
        style={styles.input}
      />
    </View>
  );
}

/** Until the last digit has been seen to land, in milliseconds. */
const LANDS = 180;

const styles = StyleSheet.create({
  // Nearly invisible rather than fully, or iOS would stop sending it touches and offering to paste.
  input: { ...StyleSheet.absoluteFill, opacity: 0.011, color: 'transparent', backgroundColor: 'transparent', borderWidth: 0, outlineColor: 'transparent', padding: 0 },
});
