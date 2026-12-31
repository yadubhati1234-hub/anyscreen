import { useEffect, useRef, useState } from 'react';
import { Image, type StyleProp, StyleSheet, Text, type TextStyle, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  FadeIn,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, fling, Icon, mix, mouse, Press, progress, project, resist, rubber, spring, springs, type, useRoom, useTheme } from '../../foundation';
import { Spinner } from '../../foundation/kit';
import { liftAt, PEEK, sizeAt } from './pile';
import type { Pile } from './ToastStack';
import { type Entry, toasts } from './toasts';

/** On a tablet or a computer, words across the whole screen are hard to read. */
const WIDEST = 460;
type Size = { width: number; height: number };

type ToastCardProps = {
  entry: Entry;
  /** 0 is the front one. Nothing once it is leaving. */
  rank: number | undefined;
  count: number;
  /** How far from the front one it lies when the pile is open. */
  inList: number;
  /** Nothing until it has been measured. */
  size: Size | undefined;
  pile: Pile;
  /** From the pile to the edge of the screen. */
  away: number;
  paused: boolean;
  /** Stays until somebody sends it away. */
  keeps: boolean;
  opened: boolean;
  haptics: boolean;
  onSize: (size: Size) => void;
  /** A mouse came or went. */
  onPoint: (to: boolean) => void;
  onHold: (held: boolean) => void;
  onOpen: (open: boolean) => void;
  onOut: () => void;
};

export function ToastCard({ entry, rank, count, inList, size, pile, away, paused, keeps, opened, haptics, onSize, onPoint, onHold, onOpen, onOut }: ToastCardProps) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const room = useRoom(true).width;
  const most = Math.min(room - 2 * SIDE, WIDEST);
  const { open, reach, frontHeight, frontWidth, parting, edge } = pile;
  const { id, edition, text, detail, icon, tone, picture, progress: done, action, duration = tone === 'busy' ? Infinity : action ? 6000 : 4000, gone } = entry;
  const stacked = !!detail && (!!picture || !!tone);

  /** Its place, as React knows it, and where the eye sees it. */
  const place = useSharedValue(rank ?? 0);
  const depth = useSharedValue(rank ?? 0);
  const width = useSharedValue(size?.width ?? 0);
  const listed = useSharedValue(inList);
  /** From the edge of the screen, 1, to its place, 0. */
  const enter = useSharedValue(1);
  const kick = useSharedValue(0);
  const seen = useSharedValue(1);
  /** Where the hand has it. */
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0, open: 0 });
  const mode = useSharedValue<'none' | 'carry' | 'fan'>('none');
  const thrown = useSharedValue(false);
  /** 1 while letting go would send it away. Its words step back, so the hand can see it. */
  const going = useSharedValue(0);

  const height = size?.height ?? 0;
  useEffect(() => {
    if (!size) return;
    if (enter.value === 1) {
      width.value = size.width;
      enter.value = withSpring(0, ARRIVE);
    } else width.value = withSpring(size.width, springs.snap);
  }, [size?.width, !size]);
  useEffect(() => {
    if (rank !== undefined) place.value = rank;
  }, [rank, place]);
  useEffect(() => {
    listed.value = withSpring(inList, springs.snap);
  }, [inList, listed]);

  // One in front that is about to leave no longer counts, so the pile closes before the hand has let go.
  useAnimatedReaction(
    () => place.value - (parting.value >= 0 && parting.value < place.value ? 1 : 0),
    (now, before) => {
      if (before === null || now === before) return;
      if (now < before) {
        depth.value = withSpring(now, springs.snap);
        return;
      }
      if (parting.value >= 0 || place.value !== now) {
        depth.value = withSpring(now, springs.snap);
        return;
      }
      // Knocked back by a new one, each a moment after the one in front of it.
      const wait = REACHES + (now - 1) * PASSES;
      depth.value = withDelay(wait, withSpring(now, KNOCKED));
      kick.value = withDelay(wait, fling(0, { ...KNOCKED, velocity: KICK / now }));
    },
  );

  const left = useRef(duration);
  useEffect(() => {
    left.current = duration;
  }, [edition, duration]);
  useEffect(() => {
    if (paused || keeps || gone || duration === Infinity) return;
    const since = Date.now();
    const timer = setTimeout(() => toasts.dismiss(id), left.current);
    return () => {
      clearTimeout(timer);
      left.current -= Date.now() - since;
    };
  }, [paused, keeps, gone, edition, duration, id]);

  // Sent away by its time or by the app: the front one goes back over the edge, the others slip down behind it.
  useEffect(() => {
    if (!gone || thrown.value) return;
    if (place.value === 0) {
      enter.value = withSpring(1, LEAVE, (done) => {
        if (done) scheduleOnRN(onOut);
      });
    } else if (!opened) {
      y.value = withSpring(edge * place.value * PEEK, { ...springs.snap, overshootClamping: true }, () => scheduleOnRN(onOut));
    } else {
      seen.value = withTiming(0, { duration: 180 }, () => scheduleOnRN(onOut));
    }
  }, [gone]);

  const release = (vx: number, vy: number) => {
    'worklet';
    if (mode.value === 'fan') {
      const speed = reach.value ? (-vy * edge) / reach.value : 0;
      const to = reach.value && open.value + project(speed, 0.99) > 0.5 ? 1 : 0;
      open.value = withSpring(to, { ...springs.settle, velocity: speed });
      y.value = withSpring(0, springs.settle);
      scheduleOnRN(onOpen, to === 1);
    } else if (mode.value === 'carry') {
      if (parting.value >= 0) {
        thrown.value = true;
        const dx = x.value + project(vx, 0.99);
        const dy = y.value + project(vy, 0.99);
        const far = (screen.width * 1.1) / Math.max(1, Math.hypot(dx, dy));
        x.value = withSpring(x.value + dx * far, { ...THROWN, velocity: vx });
        y.value = withSpring(y.value + dy * far, { ...THROWN, velocity: vy }, () => scheduleOnRN(onOut));
        scheduleOnRN(toasts.dismiss, id);
      } else {
        x.value = fling(0, { ...springs.settle, velocity: vx });
        y.value = fling(0, { ...springs.settle, velocity: vy });
      }
    }
    mode.value = 'none';
  };

  const pan = usePanGesture({
    enabled: !gone,
    minDistance: 6,
    onBegin: () => {
      cancelAnimation(x);
      cancelAnimation(y);
      scheduleOnRN(onHold, true);
    },
    onUpdate: (e) => {
      if (mode.value === 'none') {
        const { translationX: tx, translationY: ty } = e;
        if (tx === 0 && ty === 0) return;
        const out = ty * edge > 0;
        mode.value = Math.abs(tx) > Math.abs(ty) || Math.abs(x.value) > 1 || (out && open.value < 0.5) ? 'carry' : 'fan';
        if (mode.value === 'fan') cancelAnimation(open);
        from.value = { x: x.value - tx, y: y.value - ty, open: open.value + (ty * edge) / (reach.value || 1) };
      }
      if (mode.value === 'fan') {
        if (reach.value) open.value = rubber(from.value.open - (e.translationY * edge) / reach.value, 0, 1, 0.35);
        else y.value = resist(from.value.y + e.translationY, 40);
        return;
      }
      x.value = from.value.x + e.translationX;
      const down = from.value.y + e.translationY;
      // Straight away from the edge there is nowhere to go, so it gives less and less.
      y.value = down * edge > 0 || opened ? down : resist(down, 60);
      const ahead = Math.hypot(x.value + project(e.velocityX, 0.98), y.value + project(e.velocityY, 0.98));
      const goes = ahead > (parting.value >= 0 ? DECIDES * 0.8 : DECIDES);
      if (goes === parting.value >= 0) return;
      parting.value = goes ? place.value : -1;
      going.value = withTiming(goes ? 1 : 0, { duration: 120 });
      if (haptics) buzz('notch');
    },
    onDeactivate: (e) => {
      if (e.canceled) {
        parting.value = -1;
        going.value = 0;
      }
      release(e.canceled ? 0 : e.velocityX, e.canceled ? 0 : e.velocityY);
    },
    onFinalize: () => {
      if (mode.value === 'none' && !thrown.value) {
        x.value = withSpring(0, springs.settle);
        y.value = withSpring(0, springs.settle);
      }
      scheduleOnRN(onHold, false);
    },
  });
  const tap = useTapGesture({
    enabled: !gone && count > 1,
    maxDistance: 10,
    onActivate: () => {
      scheduleOnRN(onOpen, open.value < 0.5);
    },
  });
  const touch = useSimultaneousGestures(pan, tap);

  const lying = useAnimatedStyle(() => {
    const lift = liftAt(depth.value, open.value, height, frontHeight.value, listed.value) + kick.value * (1 - open.value);
    const hidden = enter.value * (height + away + 24);
    return {
      opacity: size ? seen.value * mix(1 - progress(depth.value, 2.4, 3), 1, Math.min(1, open.value)) : 0,
      transform: [
        { translateX: x.value },
        { translateY: y.value + (hidden - lift) * edge },
        { scale: sizeAt(depth.value, open.value) },
      ],
    };
  });
  // In the pile every card is as wide as the front one, so that they lie behind each other and not across. In the list
  // they all reach from side to side.
  const wide = useAnimatedStyle(() => {
    const listing = progress(open.value, 0, 1);
    return { width: mix(mix(width.value, frontWidth.value, progress(depth.value, 0, 1)), most, listing) };
  });
  const cast = useAnimatedStyle(() => ({ opacity: 1 - progress(depth.value, 0, 1) * (1 - progress(open.value, 0, 1)) }));
  const print = useAnimatedStyle(() => ({
    opacity: (1 - progress(depth.value, 0.1, 0.8) * (1 - progress(open.value, 0.25, 0.8))) * (1 - 0.55 * going.value),
  }));
  const shade = useAnimatedStyle(() => ({ opacity: 0.55 * progress(depth.value, 0, 2) * (1 - progress(open.value, 0, 1)) }));

  const covered = !opened && !!rank;
  const radius = Math.min(height / 2, picture ? 21 : 29);
  return (
    <GestureDetector gesture={touch}>
      <Animated.View
        accessibilityActions={[{ name: 'dismiss', label: 'Dismiss' }]}
        onAccessibilityAction={() => toasts.dismiss(id)}
        aria-hidden={covered}
        {...(mouse ? { onPointerEnter: () => onPoint(true), onPointerLeave: () => onPoint(false) } : null)}
        pointerEvents={gone ? 'none' : 'auto'}
        style={[styles.card, edge > 0 ? { bottom: 0 } : { top: 0 }, lying]}
      >
        <Animated.View style={[{ height: height || undefined }, size && wide]}>
          {theme.dark ? null : <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: FLOAT }, cast]} />}
          <View style={[styles.face, { borderRadius: radius, backgroundColor: theme.dark ? theme.press : theme.raised }]}>
            <Animated.View style={[styles.print, { width: most }, print]}>
              <View
                onLayout={(e) => {
                  const { width: w, height: h } = e.nativeEvent.layout;
                  if (w !== size?.width || h !== size?.height) onSize({ width: w, height: h });
                }}
                style={[styles.row, picture ? styles.tight : null, action ? styles.keyed : null, { maxWidth: most }]}
              >
                <Lead tone={tone} picture={picture} icon={icon} />
                <View style={stacked ? styles.lines : styles.words}>
                  <Words text={text} style={[type.smallLabel, { color: theme.ink }]} />
                  {detail ? <Words text={detail} style={[type.small, { color: theme.quiet }]} /> : null}
                </View>
                {/* Keeps the room. The one you see is held by the card's other end, and goes with it. */}
                {action ? (
                  <View aria-hidden style={styles.room}>
                    <ActionLabel color={theme.tint}>{action.label}</ActionLabel>
                  </View>
                ) : null}
              </View>
            </Animated.View>
            {action ? (
              <Animated.View style={[styles.end, print]}>
                <Press
                  disabled={covered}
                  hitSlop={{ top: 14, bottom: 14, left: 8, right: SIDE }}
                  onPress={() => {
                    action.onPress();
                    if (!action.keep) toasts.dismiss(id);
                  }}
                >
                  <ActionLabel color={theme.tint}>{action.label}</ActionLabel>
                </Press>
              </Animated.View>
            ) : null}
            {done === undefined ? null : <Along done={done} />}
            <Animated.View style={[styles.shade, { backgroundColor: theme.dark ? '#000000' : theme.press, borderRadius: radius, boxShadow: `inset 0px 0px 0px 0.5px ${theme.line}` }, shade]} />
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function ActionLabel({ color, children }: { color: string; children: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.key, { backgroundColor: theme.wash }]}>
      <Text maxFontSizeMultiplier={1.4} style={[type.smallLabel, { color }]}>
        {children}
      </Text>
    </View>
  );
}

/** What stands before the words. A sign on a picture keeps both: what it is about, and how it went. */
function Lead({ tone, picture, icon }: Pick<Entry, 'tone' | 'picture' | 'icon'>) {
  const theme = useTheme();
  const paint = tone === 'bad' ? theme.bad : theme.good;
  const ink = theme.dark ? '#0b0c0e' : '#ffffff';
  const sign = (size: number) => (
    <Animated.View key={tone} entering={FadeIn.duration(160)} style={{ width: size, height: size, borderRadius: size, backgroundColor: paint, alignItems: 'center', justifyContent: 'center' }}>
      {tone === 'bad' ? <Text maxFontSizeMultiplier={1} style={{ color: ink, fontSize: size * 0.66, lineHeight: size * 0.84, fontWeight: '700' }}>!</Text> : <Icon name="check" size={size * 0.62} weight={3.2} color={ink} />}
    </Animated.View>
  );
  if (picture) {
    return (
      <View>
        <Image source={picture} style={styles.picture} />
        {tone === 'busy' ? (
          <View style={[styles.picture, styles.veil]}>
            <Spinner size={18} color="#ffffff" />
          </View>
        ) : tone ? (
          <View style={[styles.corner, { backgroundColor: theme.dark ? theme.press : theme.raised }]}>{sign(15)}</View>
        ) : null}
      </View>
    );
  }
  if (tone === 'busy') return <Spinner size={20} color={theme.tint} />;
  if (tone) return sign(22);
  return typeof icon === 'string' ? <Icon name={icon} size={20} color={theme.tint} weight={2.2} /> : (icon ?? null);
}

/** How far it has come, along the bottom edge. */
function Along({ done }: { done: number }) {
  const theme = useTheme();
  const at = useSharedValue(done);
  useEffect(() => {
    at.value = withTiming(done, { duration: 260 });
  }, [done, at]);
  const long = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0, Math.min(1, at.value)) }] }));
  return (
    <View style={[styles.along, { backgroundColor: theme.wash }]}>
      <Animated.View style={[styles.run, { backgroundColor: theme.slab }, long]} />
    </View>
  );
}

/** Words that can change. The part they still have in common stays as it is, and only the rest comes in. */
function Words({ text, style }: { text: string; style: StyleProp<TextStyle> }) {
  const [shown, setShown] = useState({ text, before: text });
  if (shown.text !== text) setShown({ text, before: shown.text });
  let same = 0;
  while (same < text.length && text[same] === shown.before[same]) same++;
  return (
    <View style={styles.part}>
      <Text maxFontSizeMultiplier={1.4} style={style}>
        {text.slice(0, same)}
        <Text style={styles.clear}>{text.slice(same)}</Text>
      </Text>
      {same < text.length ? (
        <Animated.Text key={text} aria-hidden entering={FadeIn.delay(90).duration(160)} maxFontSizeMultiplier={1.4} style={[style, styles.over]}>
          {text}
        </Animated.Text>
      ) : null}
    </View>
  );
}

/** A little faster than the springs for hands, and it only just overshoots, like something slid across a counter. */
const ARRIVE = spring(0.42, 0.76);
const LEAVE = spring(0.4, 1);
/** Loose enough to go too far back once and return, which is what makes the pile look struck. */
const KNOCKED = spring(0.34, 0.48);
const THROWN = spring(0.5, 1);
/** Milliseconds until a new card reaches the one before it, and for the knock to pass on to the next. */
const REACHES = 70;
const PASSES = 38;
/** Points per second that a knock gives the second card. */
const KICK = 130;
/** A hairline, a contact shadow and a wide soft one: it lies over the page, and isn't printed on it. */
const FLOAT = '0px 0px 0px 0.5px rgba(16,18,24,0.09), 0px 2px 5px rgba(16,18,24,0.06), 0px 18px 40px -12px rgba(16,18,24,0.32)';
/** Room beside the list. */
const SIDE = 16;
/** How far from its place a card has to be heading to leave. */
const DECIDES = 84;

const styles = StyleSheet.create({
  card: { position: 'absolute', userSelect: 'none' },
  face: { flex: 1, overflow: 'hidden' },
  // As wide as the widest card, so that the words keep their place while the card changes its width under them.
  print: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingLeft: 18, paddingRight: 20, paddingVertical: 9 },
  tight: { paddingLeft: 9 },
  keyed: { paddingRight: 11 },
  words: { flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 },
  part: { flexShrink: 1, maxWidth: '100%' },
  clear: { color: 'transparent' },
  over: { position: 'absolute', left: 0, right: 0, top: 0 },
  lines: { flexShrink: 1 },
  room: { marginLeft: 4, opacity: 0 },
  key: { height: 34, borderRadius: 17, paddingHorizontal: 14, justifyContent: 'center' },
  picture: { width: 40, height: 40, borderRadius: 12 },
  veil: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.42)', alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', right: -5, bottom: -5, width: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  along: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  run: { height: 3, width: '100%', transformOrigin: 'left' },
  end: { position: 'absolute', top: 0, bottom: 0, right: 11, justifyContent: 'center' },
  shade: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
});
