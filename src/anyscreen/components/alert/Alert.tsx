import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, between, play, Press, readableOn, shadows, spring, type, useTheme } from '../../foundation';
import { Spinner } from '../../foundation/kit';
import { Glyph } from '../action-button';
import { type AlertKind, Sign } from './Sign';

export type AlertProps = {
  /** How bad it is. It shows in the colour and in the shape of the sign, so nobody has to tell red from green. */
  kind?: AlertKind;
  /** What is the matter, in a few words. */
  title: string;
  /** What it means, and what to do. */
  children?: ReactNode;
  /** Hide the rest until the title is pressed. */
  folded?: boolean;
  /** What can be done about it, right here. While `busy` is there it stands in its place, and can't be pressed. */
  action?: { label: string; onPress: () => void; busy?: string };
  /** Gives it a cross. It folds up first, then this runs. */
  onClose?: () => void;
  closeLabel?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Something the person has to know, where it matters, for as long as it is true. */
export function Alert({ kind = 'note', title, children, folded = false, action, onClose, closeLabel = 'Close', haptics = true, style }: AlertProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const solid = kind === 'problem';
  const { ink } = theme;
  const mark = { note: theme.tint, good: theme.good, warning: theme.warn, problem: theme.bad }[kind];
  // Only a problem colours its ground. Four pale colours one above the other would all ask for the same attention.
  const ground = solid ? between(theme.raised, mark, theme.dark ? 0.18 : 0.09) : theme.raised;

  const [open, setOpen] = useState(!folded);
  const [rest, setRest] = useState(0);
  const [head, setHead] = useState(0);
  const more = !!children || !!action;

  const unfold = useSharedValue(folded ? 0 : 1);
  const gone = useSharedValue(0);
  const knock = useSharedValue(0);
  useEffect(() => {
    unfold.value = withSpring(open ? 1 : 0, FOLD);
  }, [open, unfold]);
  // A problem knocks once when it appears. Nothing on it goes on moving.
  const first = useRef(true);
  useEffect(() => {
    if (!first.current) return;
    first.current = false;
    if (solid && !still) knock.value = withDelay(260, withSpring(0, { ...spring(0.16, 0.16), velocity: 26 }));
  }, [solid, still, knock]);

  const close = () => {
    if (haptics) play('tick');
    gone.value = withSpring(1, FOLD, (over) => {
      if (over && onClose) scheduleOnRN(onClose);
    });
  };

  // The space around it goes with it.
  const { marginTop, marginBottom } = StyleSheet.flatten(style) ?? {};
  const [above, below] = [marginTop, marginBottom].map((m) => (typeof m === 'number' ? m : 0));
  const size = useAnimatedStyle(() => {
    const full = head + rest * unfold.value;
    const left = 1 - Math.min(1, gone.value);
    return { height: head ? full * left : undefined, marginTop: above * left, marginBottom: below * left, opacity: Math.max(0, 1 - gone.value * 1.6) };
  });
  const body = useAnimatedStyle(() => ({ opacity: Math.max(0, unfold.value * 1.8 - 0.8) }));
  const sign = useAnimatedStyle(() => ({ transform: [{ rotate: `${knock.value * 14}deg` }] }));

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion={solid ? 'assertive' : 'polite'}
      style={[styles.root, { backgroundColor: ground, boxShadow: theme.dark || solid ? undefined : shadows.card }, style, size]}
    >
      <View onLayout={(e) => setHead(e.nativeEvent.layout.height)} style={styles.head}>
        <Press
          row={[LIT, onClose ? null : styles.wide]}
          disabled={!folded || !more}
          accessibilityLabel={title}
          aria-expanded={folded && more ? open : undefined}
          onPress={() => setOpen(!open)}
          style={styles.title}
        >
          <Animated.View style={sign}>
            <Sign kind={kind} size={26} color={mark} on={theme.dark ? ground : '#ffffff'} />
          </Animated.View>
          <Text style={[type.label, styles.words, { color: ink }]}>{title}</Text>
          {folded && more ? <Glyph name={open ? 'chevron-up' : 'chevron-down'} size={18} color={theme.quiet} weight={2.4} /> : null}
        </Press>
        {onClose ? (
          <Press accessibilityLabel={closeLabel} hitSlop={12} onPress={close} style={styles.close}>
            <Glyph name="close" size={16} color={theme.quiet} weight={2.4} />
          </Press>
        ) : null}
      </View>
      {more ? (
        <Animated.View
          pointerEvents={open ? 'auto' : 'none'}
          aria-hidden={!open}
          importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
          onLayout={(e) => setRest(e.nativeEvent.layout.height)}
          style={[styles.rest, { top: head }, body]}
        >
          {typeof children === 'string' ? <Text style={[type.small, styles.text, { color: ink }]}>{children}</Text> : children}
          {action ? (
            <Press hitSlop={4} disabled={!!action.busy} accessibilityLabel={action.busy ?? action.label} aria-busy={!!action.busy} onPress={action.onPress} style={[styles.action, { backgroundColor: solid ? mark : kind === 'note' ? theme.wash : alpha(mark, theme.dark ? 0.2 : 0.1) }]}>
              {action.busy ? <Spinner color={solid ? readableOn(mark) : mark} /> : null}
              <Text style={[type.smallLabel, { color: solid ? readableOn(mark) : mark }]}>{action.busy ?? action.label}</Text>
            </Press>
          ) : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const FOLD = spring(0.38, 1);
const LIT = { left: 6, right: 0, top: 6, bottom: 6, borderRadius: 16 };

const styles = StyleSheet.create({
  root: { borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', paddingRight: 18 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingVertical: 16 },
  words: { flex: 1, lineHeight: 22 },
  // Up to the edge of the card, past the padding of the head.
  wide: { right: -12 },
  close: { padding: 2, marginLeft: 12 },
  // In line with the title, not with the sign.
  rest: { position: 'absolute', left: 0, right: 0, paddingLeft: 56, paddingRight: 20, paddingBottom: 18, marginTop: -8, gap: 12, alignItems: 'flex-start' },
  text: { lineHeight: 21 },
  action: { height: 40, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
