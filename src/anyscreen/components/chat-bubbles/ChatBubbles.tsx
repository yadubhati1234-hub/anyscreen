import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  LinearTransition,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { resist, spring, springs, tabular, type, useTheme } from '../../foundation';
import { cornersOf, type Joined, joinedAt } from './shape';

export type ChatMessage = {
  id: string;
  text: string;
  mine: boolean;
  /** As it is written: "9:41". It comes into sight when the messages are pulled aside. */
  time: string;
  /** In place of the text: a photo, a card. */
  content?: ReactNode;
};

export type ChatBubblesProps = {
  messages: readonly ChatMessage[];
  /** The other person is writing. The dots turn into their next message. */
  typing?: boolean;
  /** Below the newest of your own: "Read 9:43". */
  state?: string;
  /** What a screen reader calls the two of you. */
  names?: { me: string; them: string; typing: string };
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { me: 'You', them: 'They', typing: 'is writing' };
const MOVE = LinearTransition.springify().duration(380).dampingRatio(0.9);
const GROW = spring(0.44, 0.78);
const BIG = 21;
const SMALL = 6;
const DOTS = { width: 64, height: 42 };
const TIMES = 64;

/** What two people say to each other. Messages of one person hold together, and typing dots grow into the message. */
export function ChatBubbles({ messages, typing = false, state, names = ENGLISH, style }: ChatBubblesProps) {
  const theme = useTheme();
  // Those that are there at the start don't come in one by one.
  const [old] = useState(() => new Set(messages.map((m) => m.id)));
  const wrote = useRef(typing);
  const grown = useRef(new Set<string>());
  const last = messages[messages.length - 1];
  if (wrote.current && !typing && last && !last.mine) grown.current.add(last.id);
  useEffect(() => {
    wrote.current = typing;
  }, [typing]);

  const pull = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: [-12, 10000],
    failOffsetY: [-10, 10],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onUpdate: (e) => {
      const to = Math.max(0, -e.translationX);
      pull.value = to > TIMES ? TIMES + resist(to - TIMES, 30) : to;
    },
    onFinalize: () => {
      pull.value = withSpring(0, springs.settle);
    },
  });
  const mine = messages.findLastIndex((m) => m.mine);
  return (
    <GestureDetector gesture={pan}>
      <View accessibilityRole="list" style={[styles.all, style]}>
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            <Bubble message={m} joined={joinedAt(messages, i, typing)} fresh={!old.has(m.id)} fromDots={grown.current.has(m.id)} pull={pull} name={m.mine ? names.me : names.them} />
            {state && i === mine ? (
              <Animated.View key="state" layout={MOVE} entering={FadeIn.delay(180).duration(160)} style={styles.state}>
                <Text style={[type.caption, { color: theme.quiet }]}>{state}</Text>
              </Animated.View>
            ) : null}
          </Fragment>
        ))}
        {typing ? <Typing joined={!!last && !last.mine} label={`${names.them} ${names.typing}`} /> : null}
      </View>
    </GestureDetector>
  );
}

type BubbleProps = { message: ChatMessage; joined: Joined; fresh: boolean; fromDots: boolean; pull: SharedValue<number>; name: string };

function Bubble({ message: { mine, text, time, content }, joined, fresh, fromDots, pull, name }: BubbleProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const t = useSharedValue(fresh && !still ? 0 : 1);
  const there = !!size;
  useEffect(() => {
    if (there) t.value = withSpring(1, GROW);
  }, [there, t]);

  const goal = cornersOf(joined, mine, BIG, SMALL);
  const corners = [useSharedValue(goal[0]), useSharedValue(goal[1]), useSharedValue(goal[2]), useSharedValue(goal[3])];
  const [a, b, c, d] = goal;
  useEffect(() => {
    [a, b, c, d].forEach((r, i) => {
      corners[i].value = withSpring(r, springs.settle);
    });
    // The four values are always the same ones.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, c, d]);
  const [tl, tr, br, bl] = corners;
  const body = useAnimatedStyle(() => {
    const round = { borderTopLeftRadius: tl.value, borderTopRightRadius: tr.value, borderBottomRightRadius: br.value, borderBottomLeftRadius: bl.value };
    if (!size) return { ...round, width: 0, height: 0, opacity: 0 };
    // Out of the typing dots, or small out of the corner it is said from.
    const from = fromDots ? DOTS : { width: size.width * 0.5, height: size.height * 0.6 };
    return { ...round, width: from.width + (size.width - from.width) * t.value, height: from.height + (size.height - from.height) * t.value, opacity: fromDots ? 1 : Math.min(1, t.value * 4) };
  });
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value * 2.6 - 1.5)), transform: [{ translateY: (1 - t.value) * (mine ? 26 : 8) }] }));
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: mine ? -pull.value : 0 }] }));
  const clock = useAnimatedStyle(() => ({ opacity: Math.min(1, pull.value / TIMES), transform: [{ translateX: TIMES - Math.min(TIMES + 12, pull.value) }] }));
  return (
    <Animated.View layout={MOVE} accessible accessibilityLabel={`${name}: ${text}, ${time}`} style={[styles.line, { marginTop: joined.above ? 3 : 14 }]}>
      <Animated.View style={[mine ? styles.mine : styles.theirs, move]}>
        <Animated.View style={[styles.body, mine ? styles.right : styles.left, { backgroundColor: mine ? theme.slab : theme.well }, body]} />
        <Animated.View onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })} style={[content ? null : styles.words, words]}>
          {content ?? <Text style={[type.body, styles.text, { color: mine ? theme.onSlab : theme.ink }]}>{text}</Text>}
        </Animated.View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.time, clock]}>
        <Text style={[type.caption, tabular, { color: theme.quiet }]}>{time}</Text>
      </Animated.View>
    </Animated.View>
  );
}

function Typing({ joined, label }: { joined: boolean; label: string }) {
  const theme = useTheme();
  const t = useSharedValue(0);
  const come = useSharedValue(0);
  useEffect(() => {
    come.value = withSpring(1, GROW);
    t.value = withDelay(120, withRepeat(withTiming(1, { duration: 1200, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [come, t]);
  const body = useAnimatedStyle(() => ({ opacity: Math.min(1, come.value * 3), transform: [{ scale: Math.max(0.01, 0.4 + 0.6 * come.value) }] }));
  return (
    <Animated.View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={label}
      style={[styles.typing, { backgroundColor: theme.well, marginTop: joined ? 3 : 14, borderTopLeftRadius: joined ? SMALL : BIG }, body]}
    >
      {[0, 1, 2].map((i) => (
        <Dot key={i} i={i} t={t} color={theme.quiet} />
      ))}
    </Animated.View>
  );
}

function Dot({ i, t, color }: { i: number; t: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => {
    const at = (t.value - i * 0.14 + 1) % 1;
    const up = at < 0.4 ? Math.sin((at / 0.4) * Math.PI) : 0;
    return { opacity: 0.45 + 0.55 * up, transform: [{ translateY: -5 * up }] };
  });
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  all: { overflow: 'hidden' },
  line: { width: '100%' },
  mine: { alignSelf: 'flex-end', maxWidth: '80%' },
  theirs: { alignSelf: 'flex-start', maxWidth: '80%' },
  body: { position: 'absolute', bottom: 0 },
  left: { left: 0 },
  right: { right: 0 },
  words: { paddingHorizontal: 15, paddingVertical: 9 },
  text: { lineHeight: 24 },
  state: { alignSelf: 'flex-end', marginTop: 6, marginRight: 6 },
  time: { position: 'absolute', right: 0, top: 0, bottom: 0, width: TIMES - 10, justifyContent: 'center', alignItems: 'flex-end' },
  typing: { ...DOTS, borderRadius: BIG, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, transformOrigin: 'left bottom' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
