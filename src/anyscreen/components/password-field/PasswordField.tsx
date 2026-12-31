import { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { Icon, play, spring, useTheme } from '../../foundation';
import { TextField, type TextFieldProps } from '../text-field';
import { ENGLISH_SPANS, spanOf, type SpanWords, verdictOn } from './guess';

export type PasswordFieldProps = Omit<TextFieldProps, 'secure' | 'hint' | 'valid' | 'multiline' | 'suffix' | 'label'> & {
  label?: string;
  /** How good it has to be before the field gets its tick, from 1 to 4. */
  enough?: 1 | 2 | 3 | 4;
  /** The line under the field. It is given how long a guess takes, for example "3 hours". */
  say?: (span: string, score: number) => string;
  /** The line under an empty field. */
  empty?: string;
  spans?: SpanWords;
};

const PINS = 24;
const TALL = 18;
/** Where the pins of a lock stand without a key: anywhere but in line. */
const REST = Array.from({ length: PINS }, (_, i) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
const RISE = spring(0.42, 0.7);

const say = (span: string, score: number) => (score === 0 && span === ENGLISH_SPANS.at_once ? 'Guessed at once' : score === 4 || span === ENGLISH_SPANS.ages ? 'Not guessed in your lifetime' : `Guessed in ${span}`);

/** A new password, and how long it would hold. The pins of the lock under it fall into line as it gets better, and then it shuts. */
export function PasswordField({ label = 'New password', value, enough = 3, say: words = say, empty = 'Four words in a row are easy to keep and hard to guess', spans = ENGLISH_SPANS, haptics = true, ...rest }: PasswordFieldProps) {
  const theme = useTheme();
  const { score, share, seconds } = verdictOn(value);
  const good = score >= enough;
  const lined = value ? Math.max(1, Math.round(Math.min(1, share / SHARES[enough]) * PINS)) : 0;

  const last = useRef(score);
  useEffect(() => {
    if (last.current === score) return;
    if (haptics && score > last.current && score < enough) play('tick');
    last.current = score;
  }, [score, enough, haptics]);
  const line = value ? words(spanOf(seconds, spans), score) : empty;
  useEffect(() => {
    if (!value) return;
    // Not after every letter: only once the typing stops.
    const id = setTimeout(() => AccessibilityInfo.announceForAccessibility(line), 900);
    return () => clearTimeout(id);
  }, [value, line]);
  return (
    <View>
      <TextField autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" {...rest} haptics={haptics} label={label} value={value} secure valid={good} hint={line} />
      <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.pins}>
        {REST.map((off, i) => (
          <Pin key={i} i={i} off={off} on={i < (good ? PINS : lined)} color={good ? theme.good : score > 1 ? theme.warn : theme.bad} pale={theme.line} />
        ))}
        <Lock shut={good} color={good ? theme.good : theme.faint} />
      </View>
    </View>
  );
}

/** Says what the pins are: the lock they belong to, which shuts when all of them are in line. */
function Lock({ shut, color }: { shut: boolean; color: string }) {
  const t = useSharedValue(shut ? 1 : 0);
  useEffect(() => {
    t.value = withDelay(shut ? 160 : 0, withSpring(shut ? 1 : 0, RISE));
  }, [shut, t]);
  const jump = useAnimatedStyle(() => ({ transform: [{ scale: 0.88 + 0.12 * t.value }] }));
  return (
    <Animated.View style={[styles.lock, jump]}>
      <Icon name={shut ? 'lock' : 'unlock'} size={22} weight={2.2} color={color} />
    </Animated.View>
  );
}

/** What `share` is at the point where each score is reached, so that all pins stand in line exactly then. */
const SHARES = { 1: 0.44, 2: 0.68, 3: 0.83, 4: 1 };

function Pin({ i, off, on, color, pale }: { i: number; off: number; on: boolean; color: string; pale: string }) {
  const t = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    t.value = withDelay(on ? (i % 8) * 14 : 0, withSpring(on ? 1 : 0, RISE));
  }, [on, i, t]);
  // Out of line it is higher or lower than the others, in line it is level with them.
  const away = (off - 0.5) * TALL;
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: away * (1 - t.value) }] }));
  const ink = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  return (
    <Animated.View style={[styles.pin, { backgroundColor: pale }, place]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: 2 }, ink]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pins: { flexDirection: 'row', justifyContent: 'space-between', height: TALL * 2, marginTop: 14, alignItems: 'center' },
  lock: { marginLeft: 6 },
  pin: { width: 4, height: TALL, borderRadius: 2 },
});
