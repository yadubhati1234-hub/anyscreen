import { type ReactNode, type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  makeMutable,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { type Feel, play, springs, useKeys, useTheme } from '../../foundation';
import { type Motion, STEP, Ticket } from './Ticket';
import { awayOf, decidingPoint, flightOf, gripOf, hang, leanOf, type Point, sideOf } from './throw';

export type Side = 'left' | 'right';

export type TicketStackRef = {
  /** Throws the top card, as a button under the pile would. */
  flick: (side: Side) => void;
  /** Brings the last card back. Does nothing when none has gone. */
  undo: () => void;
};

export type TicketStackProps<T> = {
  /** The whole pile, the top card first. Cards that were decided may stay in the list or leave it. */
  items: T[];
  keyOf: (item: T) => string;
  /** What is on a card. It is clipped to the card, so a picture may run off its edges. */
  renderItem: (item: T) => ReactNode;
  /** The colour of a card, also seen at the edges of the pile. */
  paper?: (item: T) => string;
  onDecide: (item: T, side: Side) => void;
  /** After `undo` has brought a card back. */
  onUndo?: (item: T) => void;
  /** Height of a card. The pile and the word under it take another 124 points. */
  height?: number;
  /** Read out by VoiceOver and TalkBack for the card on top. */
  label: (item: T) => string;
  /** What throwing a card to the left means, and to the right. Shown large while a card is past the deciding point. */
  left: string;
  right: string;
  /** Lies on the page under the last card. */
  empty?: ReactNode;
  haptics?: boolean;
  ref?: Ref<TicketStackRef>;
  style?: StyleProp<ViewStyle>;
};

type Decided<T> = { item: T; key: string; side: Side };

/** A pile of paper cards. Throw the top one left or right, and the next one is there. */
export function TicketStack<T>({
  items, keyOf, renderItem, paper, onDecide, onUndo, height = 440, label, left, right, empty, haptics = true, ref, style,
}: TicketStackProps<T>) {
  const theme = useTheme();
  const screen = useWindowDimensions().width;
  const [width, setWidth] = useState(0);

  const [decided, setDecided] = useState<Decided<T>[]>([]);
  const done = decided.length;
  const waiting = items.map((item) => ({ item, key: keyOf(item) })).filter((c) => !decided.some((d) => d.key === c.key));
  // Card number `done` is on top. The three before it may still be in the air, and nobody sees more than four of the rest.
  const pile = [...decided, ...waiting];
  const first = Math.max(0, done - 3);
  const drawn = pile.slice(first, done + 4);

  const [motions] = useState(() => new Map<string, Motion>());
  const cards = drawn.map(({ key }) => {
    const known = motions.get(key) ?? { x: makeMutable(0), y: makeMutable(0), turn: makeMutable(0), lift: makeMutable(0) };
    motions.set(key, known);
    return known;
  });

  /** Number of the card on top. It moves on the moment a card is thrown, so the next one can be taken at once. */
  const top = useSharedValue(0);
  const held = useSharedValue(-1);
  const grip = useSharedValue<Point>({ x: 0, y: 0 });
  const down = useSharedValue<Point>({ x: 0, y: 0 });
  /** How much the card was already turned when it was caught, beyond what the finger makes of it. */
  const carried = useSharedValue(0);
  const past = useSharedValue(0);
  const words = { left: useSharedValue(0), right: useSharedValue(0) };
  const hush = useSharedValue(0);

  const latest = useRef({ decided, waiting, onDecide, onUndo, haptics });
  useEffect(() => {
    latest.current = { decided, waiting, onDecide, onUndo, haptics };
  });
  const feel = useCallback((f: Feel) => {
    if (latest.current.haptics) play(f);
  }, []);
  const decide = useCallback((side: Side) => {
    const now = latest.current;
    const next = now.waiting[0];
    if (!next) return;
    // Two cards can go before React has drawn once, so this keeps its own count.
    now.waiting = now.waiting.slice(1);
    now.decided = [...now.decided, { ...next, side }];
    setDecided(now.decided);
    now.onDecide(next.item, side);
  }, []);

  /** Shows the word for -1 or 1, and hides it for 0. */
  const say = (side: number) => {
    'worklet';
    // Both words want the same place, so one waits until the other is out of the way.
    for (const [word, other, on] of [[words.left, words.right, side < 0], [words.right, words.left, side > 0]] as const) {
      const wait = other.value > 0.3 ? 90 : 0;
      word.value = on ? withDelay(wait, withSpring(1, springs.snap)) : withTiming(0, { duration: side === 0 ? 220 : 90 });
    }
  };

  /** Lets card `i` go to one side with the speed and the spin it has. */
  const launch = (i: number, side: -1 | 1, speed: Point, spin: number) => {
    'worklet';
    const { x, y, turn, lift } = cards[i - first];
    const { seconds, first: head } = flightOf((screen + Math.hypot(width, height)) / 2 - x.value * side, speed.x * side);
    const duration = seconds * 1000;
    const steady = { duration, easing: Easing.linear };
    x.value = withTiming(((screen + Math.hypot(width, height)) / 2) * side, { duration, easing: (u) => { 'worklet'; return head * u + (1 - head) * u * u; } });
    y.value = withTiming(y.value + speed.y * seconds, steady);
    turn.value = withTiming(turn.value + spin * seconds, steady);
    lift.value = withSpring(1, springs.snap);
    top.value = i + 1;
    held.value = -1;
    if (past.value !== side) say(side);
    past.value = 0;
    // A quick throw is over before a word could be read, so it stays a moment longer than the card.
    hush.value = 0;
    hush.value = withDelay(520, withTiming(1, { duration: 1 }, (finished) => {
      if (finished) say(0);
    }), ReduceMotion.Never);
    scheduleOnRN(decide, side < 0 ? 'left' : 'right');
  };

  /** Lays card `i` back on the pile. */
  const settle = (i: number, speed: Point, spin: number) => {
    'worklet';
    const { x, y, turn, lift } = cards[i - first];
    x.value = withSpring(0, { ...springs.settle, velocity: speed.x });
    y.value = withSpring(0, { ...springs.settle, velocity: speed.y });
    turn.value = withSpring(0, { ...springs.settle, velocity: spin });
    lift.value = withSpring(0, springs.settle);
    held.value = -1;
    say(0);
  };

  const pan = usePanGesture({
    minDistance: 2,
    maxPointers: 1,
    onBegin: (e) => {
      const card = cards[top.value - first];
      if (!card) return;
      held.value = top.value;
      past.value = 0;
      cancelAnimation(card.x);
      cancelAnimation(card.y);
      cancelAnimation(card.turn);
      const touch = { x: e.x - width / 2, y: e.y - height / 2 };
      down.value = touch;
      carried.value = card.turn.value;
      grip.value = gripOf(touch, { x: card.x.value, y: card.y.value, turn: card.turn.value });
      card.lift.value = withSpring(1, springs.snap);
    },
    onUpdate: (e) => {
      if (held.value < 0) return;
      const card = cards[held.value - first];
      const touch = { x: e.x - width / 2, y: e.y - height / 2 };
      const moved = { x: touch.x - down.value.x, y: touch.y - down.value.y };
      const pose = hang(grip.value, touch, carried.value + leanOf(grip.value, moved));
      card.x.value = pose.x;
      card.y.value = pose.y;
      card.turn.value = pose.turn;

      // Once past the point it has to come back a little further, so it doesn't flicker on the line.
      const enough = decidingPoint(width) - (past.value === 0 ? 0 : 10);
      const now = Math.abs(pose.x) > enough ? Math.sign(pose.x) : 0;
      if (now === past.value) return;
      past.value = now;
      cancelAnimation(hush);
      say(now);
      scheduleOnRN(feel, 'notch');
    },
    onDeactivate: (e) => {
      const i = held.value;
      if (i < 0) return;
      const { x, turn } = cards[i - first];
      const speed = e.canceled ? { x: 0, y: 0 } : { x: e.velocityX, y: e.velocityY };
      // The spin is however fast the lean was changing as the finger let go.
      const moved = { x: e.x - width / 2 - down.value.x, y: e.y - height / 2 - down.value.y };
      const before = { x: moved.x - speed.x / 60, y: moved.y - speed.y / 60 };
      const spin = (leanOf(grip.value, moved) - leanOf(grip.value, before)) * 60;
      const side = e.canceled ? 0 : sideOf(x.value, speed.x, width);
      if (side === 0) settle(i, speed, spin);
      else launch(i, side, speed, spin || turn.value);
    },
    onFinalize: () => {
      if (held.value >= 0) settle(held.value, { x: 0, y: 0 }, 0);
    },
  });

  const flick = (side: Side) => {
    if (!latest.current.waiting.length) return;
    const way = side === 'left' ? -1 : 1;
    scheduleOnUI(() => {
      'worklet';
      if (cards[top.value - first]) launch(top.value, way, { x: way * 500, y: -120 }, way * 26);
    });
  };
  const undo = () => {
    const now = latest.current;
    const last = now.decided.at(-1);
    if (!last) return;
    now.decided = now.decided.slice(0, -1);
    now.waiting = [last, ...now.waiting];
    setDecided(now.decided);
    now.onUndo?.(last.item);
    const card = motions.get(last.key)!;
    const back = now.decided.length;
    scheduleOnUI(() => {
      'worklet';
      top.value = back;
      for (const part of [card.x, card.y, card.turn, card.lift]) part.value = withSpring(0, springs.sheet);
      say(0);
    });
  };
  useImperativeHandle(ref, () => ({ flick, undo }));
  useKeys(waiting.length > 0, (key) => {
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
    flick(key === 'ArrowLeft' ? 'left' : 'right');
    return true;
  });

  /** The page under the pile is uncovered by the last card as it goes. */
  const last = cards.at(-1);
  const bare = useAnimatedStyle(() => ({ opacity: last ? awayOf(last.x.value, width) : 1 }));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ height: height + 124 }, style]}>
      {waiting.length ? null : <Animated.View style={[StyleSheet.absoluteFill, bare]}>{empty}</Animated.View>}
      <Word side="right" text={left} shown={words.left} top={height} color={theme.ink} />
      <Word side="left" text={right} shown={words.right} top={height} color={theme.ink} />
      {width > 0 ? (
        <GestureDetector gesture={pan}>
          <View pointerEvents="box-none" style={{ height, cursor: 'grab' as never }}>
            {drawn
              .map(({ item, key }, k) => {
                const onTop = first + k === done;
                return (
                  <Ticket
                    key={key}
                    motion={cards[k]}
                    ahead={cards.slice(0, k)}
                    paper={paper?.(item) ?? theme.raised}
                    askew={ASKEW[(first + k) % ASKEW.length]}
                    width={width}
                    height={height}
                    pointerEvents={first + k < done ? 'none' : 'auto'}
                    accessible={onTop}
                    aria-hidden={!onTop}
                    importantForAccessibility={onTop ? 'yes' : 'no-hide-descendants'}
                    accessibilityLabel={label(item)}
                    accessibilityActions={[{ name: 'left', label: left }, { name: 'right', label: right }]}
                    onAccessibilityAction={(e) => flick(e.nativeEvent.actionName as Side)}
                  >
                    {renderItem(item)}
                  </Ticket>
                );
              })
              .reverse()}
          </View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

type WordProps = { side: Side; text: string; shown: Motion['x']; top: number; color: string };

/** Printed on the page, on the side the card has left. It slides out from under the pile, and back. */
function Word({ side, text, shown, top, color }: WordProps) {
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (shown.value - 1) * 90 }] }));
  return (
    <View style={[styles.slot, { top: top + STEP * 2 }]} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
      <Animated.Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={[styles.word, { color, textAlign: side }, slide]}>
        {text}
      </Animated.Text>
    </View>
  );
}

/** Nobody lays a pile down perfectly straight. In degrees, card by card. */
const ASKEW = [0, 1.5, -1.2, 0.9, -1.7];

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, right: 0, height: 90, paddingTop: 14, overflow: 'hidden' },
  word: { fontSize: 60, lineHeight: 72, fontWeight: '700', letterSpacing: -2.4 },
});
