import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Box, buzz, clamp, Icon, mix, progress, shadows, Slab, spring, springs, type, useBack, useHoverOn, useInsets, useRefold, useTheme } from '../../foundation';
import { type Group, INSET, lay, type Option, optionAt, PAD, place, type Sizes } from './layout';
import { Rows } from './Rows';
import type { Face } from './Word';

export type Finger = { x: number; y: number; down: boolean };

type ListProps = {
  options: readonly (Option | Group)[];
  selected: string | null;
  face: Face;
  sizes: Sizes;
  /** Shown in the field at the top, if the list can be searched. */
  search?: string;
  none: string;
  haptics: boolean;
  /** Where the word on the page is. It is asked again when the list closes, because a choice can move it. */
  home: Box;
  findHome: (done: (box: Box) => void) => void;
  finger: SharedValue<Finger | null>;
  /** 1 while the word is here. */
  away: SharedValue<number>;
  onChoose: (value: string) => void;
  onGone: () => void;
  /** What stood on the page, if nothing has been chosen yet. */
  ghost: ReactNode;
};

/**
 * The list. Closed, it is exactly as large as the word it opens from, and lies over it. Opening, only its edges move away:
 * the rows are already where they are going to be. Closing, it comes together around the chosen row and goes home with it.
 */
export function List({ options, selected, face, sizes, search, none, haptics, home, findHome, finger, away, onChoose, onGone, ghost }: ListProps) {
  const theme = useTheme();
  const insets = useInsets();
  const [query, setQuery] = useState('');
  const whole = useMemo(() => lay(options, sizes), [options, sizes]);
  const { entries, height } = useMemo(() => lay(options, sizes, query), [options, sizes, query]);
  const tops = useMemo(() => entries.map((e) => ({ top: e.top, height: e.height, open: !!e.option && !e.option.disabled })), [entries]);
  const middleOf = (i: number) => (entries[i] ? entries[i].top + sizes.row / 2 : PAD + sizes.row / 2);
  const now = Math.max(0, entries.findIndex((e) => (selected === null ? e.option : e.key === selected)));

  const [screen, setScreen] = useState<{ width: number; height: number } | null>(null);
  const [wide, setWide] = useState(0);
  const head = search === undefined ? 0 : HEAD;
  const [spot, setSpot] = useState<ReturnType<typeof place> | null>(null);
  useEffect(() => {
    if (spot || !screen || !wide) return;
    const free = screen.height - insets.top - insets.bottom - 2 * SIDE;
    setSpot(
      place({
        home,
        middle: head + middleOf(now),
        row: sizes.row,
        head,
        size: { width: Math.ceil(Math.max(wide, home.width + 2 * INSET, head ? 260 : 0)), height: head + whole.height },
        least: head + sizes.row * 4.5,
        // A list with a field stays clear of the keyboard from the start.
        room: { x: insets.left + SIDE, y: insets.top + SIDE, width: screen.width - insets.left - insets.right - 2 * SIDE, height: search === undefined ? free : free * 0.52 },
      }),
    );
  }, [screen, wide]);

  /** 0 is the word on the page, 1 the open list. */
  const t = useSharedValue(0);
  const at = useSharedValue(home);
  const middle = useSharedValue(head + middleOf(now));
  const phase = useSharedValue<'open' | 'down'>('open');
  const [open, setOpen] = useState(true);
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const scrolled = useAnimatedScrollHandler((e) => {
    offset.value = e.contentOffset.y;
  });
  const win = spot ?? NOWHERE;
  const longer = head + whole.height > win.height + 1;
  const tall = useSharedValue(0);
  useEffect(() => {
    if (spot) tall.value = tall.value ? withSpring(Math.min(spot.height, head + Math.max(height, query ? sizes.row : 0)), springs.snap) : spot.height;
  }, [spot, height]);

  const started = useRef(false);
  const start = () => {
    if (!spot || started.current) return;
    started.current = true;
    scroller.current?.scrollTo({ y: spot.scroll, animated: false });
    // A frame later the list has scrolled, and the two words are one.
    offset.value = spot.scroll;
    requestAnimationFrame(() => {
      away.value = 1;
      t.value = withSpring(1, OPEN);
    });
  };

  const slabOn = useSharedValue(0);
  const slabTop = useSharedValue(0);
  const slabTall = useSharedValue(sizes.row);
  /** The option under the finger, or -1. */
  const row = useSharedValue(-1);
  const from = useSharedValue<{ x: number; y: number } | null>(null);
  /** A list that opens under a finger takes no notice of it until it moves. */
  const awake = useSharedValue(false);

  const close = (value: string | null, i: number) => {
    if (phase.value === 'down') return;
    phase.value = 'down';
    setOpen(false);
    if (value !== null) onChoose(value);
    // By the next frame the page has made room for the new word.
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        findHome((box) => {
          at.value = box;
          middle.value = head + middleOf(i);
          slabOn.value = withTiming(0, { duration: 110 });
          t.value = withSpring(0, SHUT, (done) => {
            if (done) scheduleOnRN(onGone);
          });
        }),
      ),
    );
  };
  const choose = (i: number) => {
    const option = entries[i]?.option;
    if (option && !option.disabled) close(option.value, i);
  };
  const cancel = () => close(null, now);
  useBack(open, cancel);
  useRefold(open, cancel);

  const light = (i: number, jump: boolean) => {
    'worklet';
    slabTop.value = jump ? tops[i].top : withSpring(tops[i].top, springs.track);
    slabTall.value = jump ? tops[i].height : withSpring(tops[i].height, springs.track);
    slabOn.value = withTiming(1, { duration: 70 });
  };
  const follow = (x: number, y: number) => {
    'worklet';
    from.value ??= { x, y };
    if (Math.hypot(x - from.value.x, y - from.value.y) > SLOP) awake.value = true;
    if (!awake.value || phase.value !== 'open' || !win.width) return;
    const inside = x > win.x - STRAY && x < win.x + win.width + STRAY && y > win.y + head && y < win.y + win.height;
    const next = inside ? optionAt(tops, y - win.y - head + offset.value) : -1;
    if (next === row.value) return;
    if (next >= 0) light(next, slabOn.value < 0.1);
    else slabOn.value = withTiming(0, { duration: 90 });
    if (haptics && next >= 0) buzz('tick');
    row.value = next;
  };
  useAnimatedReaction(
    () => finger.value,
    (is, was) => {
      if (is) follow(is.x, is.y);
      if (!was?.down || is?.down) return;
      const moved = awake.value;
      const outside = is && win.width > 0 && (is.x < win.x || is.x > win.x + win.width || is.y < win.y || is.y > win.y + win.height);
      if (is && row.value >= 0) scheduleOnRN(choose, row.value);
      else if (moved && outside) scheduleOnRN(cancel);
      row.value = -1;
      awake.value = false;
      from.value = null;
    },
    [tops, win, haptics],
  );
  // Held near an end, a long list goes on by itself.
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const held = finger.value;
    if (!held?.down || !awake.value || !longer || phase.value !== 'open') return;
    const into = clamp((win.y + head + EDGE - held.y) / EDGE, 0, 1) - clamp((held.y - (win.y + win.height - EDGE)) / EDGE, 0, 1);
    if (into === 0) return;
    const most = head + height - win.height;
    scrollTo(scroller, 0, clamp(offset.value - into * SPEED * (timeSincePreviousFrame ?? 16), 0, most), false);
    follow(held.x, held.y);
  });
  // On a list that fits, a finger holds the slab from the first touch. A longer one scrolls, and its rows are pressed.
  const slide = usePanGesture({
    enabled: open && !longer,
    minDistance: 0,
    onActivate: (e) => {
      awake.value = true;
      finger.value = { x: win.x + e.x, y: win.y + head + e.y, down: true };
    },
    onUpdate: (e) => {
      finger.value = { x: win.x + e.x, y: win.y + head + e.y, down: true };
    },
    onDeactivate: (e) => {
      finger.value = e.canceled ? null : { x: win.x + e.x, y: win.y + head + e.y, down: false };
    },
  });

  // On a keyboard the arrows move the slab, Enter chooses and Escape or Tab leaves it as it was.
  const keyed = useRef(now);
  const lit = useRef(false);
  const hear = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    lit.current = false;
    keyed.current = query ? tops.findIndex((o) => o.open) : now;
  }, [query]);
  useEffect(() => {
    hear.current = (e) => {
      if (!open || !spot) return;
      const step = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0 }[e.key];
      if (step !== undefined) {
        if (search !== undefined && (e.key === 'Home' || e.key === 'End')) return;
        const may = tops.flatMap((o, i) => (o.open ? [i] : []));
        if (may.length) {
          const from = may.indexOf(keyed.current);
          const to = e.key === 'Home' ? may[0] : e.key === 'End' ? may[may.length - 1] : !lit.current && from >= 0 && !query ? may[from] : !lit.current ? may[0] : may[(from + step + may.length) % may.length];
          light(to, !lit.current);
          keyed.current = to;
          lit.current = true;
          const seen = win.height - head;
          const { top, height: high } = tops[to];
          if (top < offset.value + PAD) scroller.current?.scrollTo({ y: Math.max(0, top - sizes.row), animated: false });
          else if (top + high > offset.value + seen - PAD) scroller.current?.scrollTo({ y: top + high - seen + sizes.row, animated: false });
        }
      } else if (e.key === 'Enter' && (query || lit.current)) choose(keyed.current);
      else if (e.key === 'Tab') cancel();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const on = (e: KeyboardEvent) => hear.current(e);
    window.addEventListener('keydown', on, true);
    return () => window.removeEventListener('keydown', on, true);
  }, []);

  // A mouse has the slab under it before it is pressed.
  const { at: near, hover } = useHoverOn((x, y) => (y > head && x >= 0 && x <= win.width ? optionAt(tops, y - head + offset.value) : -1));
  useAnimatedReaction(
    () => near.value,
    (now, was) => {
      if (was === null || now === was || phase.value !== 'open') return;
      if (now >= 0) light(now, slabOn.value < 0.1);
      else slabOn.value = withTiming(0, { duration: 120 });
    },
    [tops],
  );

  const veil = useAnimatedStyle(() => ({ opacity: VEIL * clamp(t.value, 0, 1) }));
  const frame = useAnimatedStyle(() => {
    const shut = at.value;
    return {
      opacity: away.value,
      left: mix(shut.x - INSET, win.x, t.value),
      top: mix(shut.y + (shut.height - sizes.row) / 2, win.y, t.value),
      width: mix(shut.width + 2 * INSET, win.width, t.value),
      height: mix(sizes.row, tall.value, t.value),
    };
  }, [win, sizes]);
  const surface = useAnimatedStyle(() => ({ opacity: progress(t.value, 0, 0.3) }));
  // The rows stay with the screen while the edges move, so that the chosen one never leaves the word.
  const held = useAnimatedStyle(
    () => ({ transform: [{ translateY: mix(sizes.row / 2 - middle.value + offset.value, 0, t.value) }] }),
    [sizes],
  );
  const slab = useAnimatedStyle(() => ({ opacity: slabOn.value, height: slabTall.value, transform: [{ translateY: slabTop.value }] }));
  const under = useAnimatedStyle(() => ({ transform: [{ translateY: -slabTop.value }] }));
  const others = useAnimatedStyle(() => ({ opacity: progress(t.value, 0.04, 0.3) }));
  const arriving = useAnimatedStyle(() => ({ opacity: selected === null ? progress(t.value, 0.1, 0.5) : 1 }));
  const leaving = useAnimatedStyle(() => ({ opacity: 1 - progress(t.value, 0, 0.35) }));

  const picture = { entries, sizes, face, chosen: selected, ticked: t };
  const corner = Math.min(22, sizes.row / 2);
  return (
    <View pointerEvents={open ? 'auto' : 'none'} onLayout={(e) => setScreen(e.nativeEvent.layout)} onAccessibilityEscape={cancel} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.ground }, veil]} />
      <Pressable accessible={false} tabIndex={-1} onPress={cancel} style={StyleSheet.absoluteFill} />
      {spot ? null : (
        <View {...UNSAID} style={styles.trial} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
          <Rows {...picture} entries={whole.entries} ink={theme.ink} quiet={theme.quiet} off={theme.faint} />
        </View>
      )}
      {spot ? (
        <Animated.View accessibilityRole="menu" {...hover} style={[styles.frame, frame]}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: corner, borderCurve: 'continuous', backgroundColor: theme.raised, boxShadow: theme.dark ? RIM : shadows.raised },
              surface,
            ]}
          />
          <View style={[styles.clip, { borderRadius: corner }]}>
            <Animated.View style={[{ width: win.width, height: win.height }, held]}>
              {search === undefined ? null : (
                <View style={[styles.head, { height: head }]}>
                  <Icon name="search" size={18} color={theme.quiet} weight={2.4} />
                  <TextInput
                    accessibilityLabel={search}
                    placeholder={search}
                    placeholderTextColor={theme.quiet}
                    value={query}
                    onChangeText={setQuery}
                    autoCorrect={false}
                    maxFontSizeMultiplier={1.4}
                    cursorColor={theme.ink}
                    selectionColor={theme.ink}
                    style={[type.body, styles.field, WEB, { color: theme.ink }]}
                  />
                  <View style={[styles.rule, { backgroundColor: theme.line }]} />
                </View>
              )}
              <GestureDetector gesture={slide}>
                <Animated.ScrollView
                  ref={scroller}
                  scrollEnabled={longer}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  overScrollMode="never"
                  bounces={longer}
                  scrollEventThrottle={16}
                  onScroll={scrolled}
                  onContentSizeChange={start}
                  style={styles.scroll}
                >
                  <Animated.View style={[{ height, paddingVertical: PAD }, arriving]}>
                    <Rows
                      {...picture}
                      rest={others}
                      ink={theme.ink}
                      quiet={theme.quiet}
                      off={theme.faint}
                      onPressIn={(i) => light(i, true)}
                      onPressOut={() => {
                        if (row.value < 0 && near.value < 0 && phase.value === 'open') slabOn.value = withTiming(0, { duration: 120 });
                      }}
                      onPress={choose}
                    />
                    {/* The rows again, in the colour that is read on the slab, seen only through it. */}
                    <Animated.View {...UNSAID} style={[styles.slab, { borderRadius: corner - PAD }, slab]}>
                      <Slab radius={corner - PAD} />
                      <Animated.View style={[styles.under, { width: win.width }, under]}>
                        <Rows {...picture} ink={theme.onSlab} quiet={theme.onSlab} off={theme.onSlab} />
                      </Animated.View>
                    </Animated.View>
                  </Animated.View>
                  {tops.length ? null : <Text style={[type.body, styles.none, { color: theme.quiet }]}>{none}</Text>}
                </Animated.ScrollView>
              </GestureDetector>
            </Animated.View>
            {selected === null ? <Animated.View {...UNSAID} style={[styles.ghost, { height: sizes.row }, leaving]}>{open ? ghost : null}</Animated.View> : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const NOWHERE = { x: 0, y: 0, width: 0, height: 0, scroll: 0 };
const HEAD = 54;
/** Between the list and the edges of the screen. */
const SIDE = 6;
/** How far a finger moves before a list that opened under it notices, and how far it may stray to the side. */
const SLOP = 8;
const STRAY = 28;
/** Within this many points of an end a held list moves on, by up to `SPEED` points in a millisecond. */
const EDGE = 56;
const SPEED = 0.7;
/** The page steps back to its own colour, so the words around the list turn to a trace. */
const VEIL = 0.8;
/** Edges that travel far: slower than a small part, and no bounce to show an empty strip. */
const OPEN = spring(0.36, 0.92);
const SHUT = { ...spring(0.34, 0.95), energyThreshold: 1e-6 };
const RIM = 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.14), inset 0px 1px 0px rgba(255,255,255,0.12)';
const UNSAID = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true, pointerEvents: 'none' } as const;
const WEB = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

const styles = StyleSheet.create({
  frame: { position: 'absolute' },
  trial: { position: 'absolute', opacity: 0 },
  clip: { ...StyleSheet.absoluteFill, borderCurve: 'continuous', overflow: 'hidden' },
  scroll: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: INSET },
  field: { flex: 1, minWidth: 0, alignSelf: 'stretch', padding: 0, borderWidth: 0 },
  rule: { position: 'absolute', left: INSET, right: INSET, bottom: 0, height: StyleSheet.hairlineWidth },
  slab: { position: 'absolute', left: PAD, right: PAD, top: 0, overflow: 'hidden', borderCurve: 'continuous' },
  under: { position: 'absolute', left: -PAD, top: PAD },
  none: { paddingHorizontal: INSET, paddingVertical: 12 },
  ghost: { position: 'absolute', left: INSET, top: 0, justifyContent: 'center' },
});
