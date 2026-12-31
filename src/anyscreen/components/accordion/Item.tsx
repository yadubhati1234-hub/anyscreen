import { type ReactNode, useContext, useEffect, useState } from 'react';
import { PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { gradient, spring, springs, type, useHover, useTheme } from '../../foundation';
import { follow, GroupContext, PlaceContext } from './group';
import { shownOf, tipOf } from './open';

export type AccordionItemProps = {
  /** The question. */
  title: string;
  /** A word or a price at the other end, for what is worth knowing without opening it. */
  aside?: string;
  /** The answer: text, or anything else. */
  children: ReactNode;
};

export function Item({ title, aside, children }: AccordionItemProps) {
  const theme = useTheme();
  const group = useContext(GroupContext);
  const place = useContext(PlaceContext);
  if (!group) throw new Error('Anyscreen: an Accordion.Item has to be inside an Accordion.');
  const { page, tap } = group;
  const isOpen = group.open.includes(place);

  /** 0 to 1. */
  const open = useSharedValue(isOpen ? 1 : 0);
  const tall = useSharedValue(0);
  const press = useSharedValue(0);
  const { over, hover } = useHover();
  // A closed answer isn't there at all, for a screen reader or for a keyboard.
  const [there, setThere] = useState(isOpen);
  if (isOpen && !there) setThere(true);

  useEffect(() => {
    open.value = withSpring(isOpen ? 1 : 0, { ...SLIDE, energyThreshold: 1e-6 }, (finished) => {
      if (finished && !isOpen) scheduleOnRN(setThere, false);
    });
  }, [isOpen, open]);

  useAnimatedReaction(
    () => ({ open: open.value, shown: shownOf(open.value, tall.value, PIXELS) }),
    (now, before) => {
      // Only what the slide changes. An answer that grows by itself isn't followed.
      if (before && now.open !== before.open && now.shown !== before.shown) follow(page, place, now.shown - before.shown);
    },
    [page, place],
  );
  const window = useAnimatedStyle(() => ({
    height: open.value >= 0.9995 || (tall.value === 0 && open.value > 0.5) ? 'auto' : shownOf(open.value, tall.value, PIXELS),
  }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, 6 * open.value * (1 - open.value)) }));

  return (
    <View>
      <View style={[styles.line, { backgroundColor: theme.line }]} />
      <Pressable
        {...hover}
        accessibilityRole="button"
        accessibilityLabel={aside ? `${title}, ${aside}` : title}
        accessibilityState={{ expanded: isOpen }}
        aria-expanded={isOpen}
        onPressIn={() => {
          press.value = withSpring(1, springs.track);
        }}
        onPressOut={() => {
          press.value = withSpring(0, springs.settle);
        }}
        onPress={() => tap(place)}
        style={styles.question}
      >
        <Text style={[styles.title, { color: theme.ink }]}>{title}</Text>
        {aside ? <Text style={[type.body, styles.aside, { color: theme.quiet }]}>{aside}</Text> : null}
        <Mark open={open} press={press} over={over} />
      </Pressable>
      <Animated.View style={[styles.window, window]} pointerEvents={isOpen ? 'auto' : 'none'}>
        {there ? (
          <View
            aria-hidden={!isOpen}
            accessibilityElementsHidden={!isOpen}
            importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
            onLayout={(e) => {
              tall.value = e.nativeEvent.layout.height;
            }}
            style={styles.answer}
          >
            {typeof children === 'string' ? <Text style={[type.body, styles.text, { color: theme.quiet }]}>{children}</Text> : children}
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.shade, theme.dark ? SHADE.dark : SHADE.light, shade]} />
      </Animated.View>
    </View>
  );
}

type MarkProps = { open: SharedValue<number>; press: SharedValue<number>; over: SharedValue<number> };

/** A plus on a small disc. The disc fills while the plus turns into a minus. */
function Mark({ open, press, over }: MarkProps) {
  const theme = useTheme();
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.08 * over.value - 0.12 * press.value }] }));
  const near = useAnimatedStyle(() => ({ opacity: Math.max(over.value, press.value) }));
  const full = useAnimatedStyle(() => ({ opacity: open.value }));
  const upright = useAnimatedStyle(() => ({ transform: [{ rotate: `${tipOf(open.value, press.value)}deg` }] }));
  const plus = (color: string) => (
    <>
      <View style={[styles.lying, { backgroundColor: color }]} />
      <Animated.View style={[styles.upright, { backgroundColor: color }, upright]} />
    </>
  );
  return (
    <Animated.View style={[styles.mark, { backgroundColor: theme.well }, disc]}>
      <Animated.View style={[styles.disc, { backgroundColor: theme.press }, near]} />
      {plus(theme.ink)}
      <Animated.View style={[styles.disc, { backgroundColor: theme.slab }, full]}>{plus(theme.onSlab)}</Animated.View>
    </Animated.View>
  );
}

const PIXELS = PixelRatio.get();
/** The same for opening and closing, so that one makes room exactly as fast as the other takes it. No bounce: it would
 *  show a strip of empty page under the last line. */
const SLIDE = spring(0.44, 1);

/** The next question lies over the answer while it slides, so it darkens the line it is about to leave. */
const SHADE = {
  light: gradient('linear-gradient(0deg, rgba(0,0,0,0.09) 0%, rgba(0,0,0,0) 100%)'),
  dark: gradient('linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%)'),
};

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth },
  question: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, minHeight: 62, paddingVertical: 16, userSelect: 'none', cursor: 'pointer' },
  title: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: '600', letterSpacing: -0.35, paddingVertical: 3 },
  aside: { lineHeight: 30 },
  mark: { width: 30, height: 30, borderRadius: 15 },
  disc: { ...StyleSheet.absoluteFill, borderRadius: 15 },
  lying: { position: 'absolute', left: 9, top: 14, width: 12, height: 2, borderRadius: 1 },
  upright: { position: 'absolute', left: 14, top: 9, width: 2, height: 12, borderRadius: 1 },
  window: { overflow: 'hidden' },
  // Clear of the marks, so that a line of the answer ends where a line of the question does.
  answer: { paddingEnd: 42, paddingBottom: 22 },
  text: { lineHeight: 25 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 16 },
});
