import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, type HostInstance, Platform, type StyleProp, StyleSheet, Text, type TextStyle, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  makeMutable,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { clamp, ltr, spring, useTheme } from '../../foundation';
import { layOut, pair, type Spot, toMeasure } from './letters';

export type WordChangeProps = {
  /** What it says. Set another text and it turns into that one. It wraps between words, and at `\n`. */
  text: string;
  size: number;
  /** Your own typeface, by the name it was loaded under. Load it before this is on the screen, because every letter is measured. */
  fontFamily?: string;
  /** 600 unless you say. With a `fontFamily` it is left to the typeface, whose file usually is one weight. */
  weight?: TextStyle['fontWeight'];
  align?: 'left' | 'center' | 'right';
  /** The theme's ink unless you say. */
  color?: string;
  /** Space between letters, in points. Unless you say, it closes up as the type gets bigger. */
  tracking?: number;
  /** Always keep room for this many lines, so that nothing around the text moves when it needs more or fewer. */
  lines?: number;
  /** Which end of that room the text stands at when it doesn't fill it. */
  stand?: 'top' | 'bottom';
  /** Whether VoiceOver and TalkBack read out a new text by themselves. Leave it on for one text on a screen. */
  announce?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A letter in flight. It is a plain object with its own shared values, so that a change can start from wherever it is. */
type Letter = {
  id: number;
  spot: Spot;
  gone: boolean;
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** How far it has sunk into the baseline, 0 to 1. */
  sunk: SharedValue<number>;
  /** How far it has stepped back to let others by, 0 to 1. */
  back: SharedValue<number>;
};
type Face = { line: number; baseline: number };
/** What is on screen: `lines` is `text` with its breaks. While letters fly, `lines` only holds the room for them. */
type Scene = { text: string; lines: string; key: string; spots: Spot[]; letters: Letter[] };

/** Big type that turns from one word or line into another. Letters they share travel, the rest go through the baseline. */
export function WordChange({
  text,
  size,
  fontFamily,
  weight = fontFamily ? 'normal' : '600',
  align = 'left',
  color,
  tracking = -size * clamp(0.011 + (size - 17) * 0.0005, 0.011, 0.035),
  lines = 1,
  stand = 'top',
  announce = true,
  style,
}: WordChangeProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const root = useRef<HostInstance>(null);
  const [width, setWidth] = useState(0);
  const [scene, setScene] = useState<Scene | null>(null);

  const font = useMemo<TextStyle>(
    () => ({ fontFamily, fontSize: size, lineHeight: Math.ceil(size * LEADING), fontWeight: weight, letterSpacing: tracking }),
    [fontFamily, size, weight, tracking],
  );
  const face = `${fontFamily ?? ''} ${size} ${weight} ${tracking} ${fontScale}`;
  const key = `${face} ${width} ${align} ${lines} ${stand}`;
  const settled = scene?.text === text && scene.key === key;

  // Everything is measured and set going before the first frame with the new text is drawn.
  useLayoutEffect(() => {
    if (settled || !root.current) return;
    const box = root.current.getBoundingClientRect();
    const known = facts.get(face)!;
    // An ancestor may be scaled at this moment, for example a button under a finger.
    const room = box.width / known.scale;
    const rows = layOut(text, room, (part) => known.widths.get(part) ?? 0);
    const shift = { left: 0, center: 0.5, right: 1 }[align];
    const top = stand === 'bottom' ? Math.max(0, lines - rows.length) * known.line : 0;
    const spots = rows.flatMap((row, i) =>
      row.letters.map(({ x, ...letter }) => ({ ...letter, x: x + (room - row.width) * shift, y: top + i * known.line })),
    );
    const next = { text, lines: rows.map((r) => r.text).join('\n'), key, spots };
    const moves = scene && scene.key === key && !still;
    if (scene && !moves) scene.letters.forEach(halt);
    setScene({ ...next, letters: moves ? change(scene, spots, size, known) : [] });
  }, [settled, scene, text, key, face, align, lines, stand, size, still]);

  // Once all is quiet the letters make way for one ordinary text: selectable, and set by the platform itself.
  useEffect(() => {
    if (!scene?.letters.length) return;
    const id = setTimeout(() => {
      scene.letters.forEach(halt);
      setScene({ ...scene, letters: [] });
    }, REST);
    return () => clearTimeout(id);
  }, [scene]);

  const spoken = useRef(text);
  useEffect(() => {
    if (spoken.current === text) return;
    spoken.current = text;
    // Android and the web have live regions. iOS has to be told.
    if (announce && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
  }, [text, announce]);

  const known = facts.get(face);
  const flying = scene?.letters ?? [];
  const ink = { color: color ?? theme.ink };
  return (
    <View
      ref={root}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      accessibilityLiveRegion={announce ? 'polite' : 'none'}
      style={[
        { minHeight: lines * Math.ceil(size * LEADING) * Math.min(fontScale, LARGEST), justifyContent: stand === 'bottom' ? 'flex-end' : 'flex-start' },
        style,
      ]}
    >
      <Text selectable maxFontSizeMultiplier={LARGEST} style={[styles.text, font, ink, { textAlign: align, opacity: flying.length ? 0 : 1 }]}>
        {settled ? scene.lines : text}
      </Text>
      {flying.length > 0 && known ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, ltr]} aria-hidden importantForAccessibility="no-hide-descendants">
          {flying.map((letter) => (
            <Flying key={letter.id} letter={letter} face={known} size={size} font={font} color={ink.color} />
          ))}
        </View>
      ) : null}
      <Ruler text={text} face={face} font={font} />
    </View>
  );
}

/** Sends every letter on its way, and returns all that are now on screen. */
function change(scene: Scene, to: Spot[], size: number, face: Face): Letter[] {
  const from = scene.letters.length ? scene.letters : scene.spots.map((spot) => make(spot, spot.x, spot.y, 0));
  // Paired by where they are at this moment, which for a letter in flight isn't where it was going.
  const now = from.map(({ spot, x, y }) => ({ char: spot.char, x: x.get(), y: y.get() }));
  const span = Math.max(...now.map((s) => s.x), ...to.map((s) => s.x)) + size;
  const { source, splits, joins } = pair(now, to, Math.max(span * 0.7, size * 2), (i) => from[i].gone);

  const send = (letter: Letter, spot: Spot, start: { x: number; y: number }, wait: number) => {
    letter.spot = spot;
    const far = Math.hypot(spot.x - start.x, spot.y - start.y);
    const depth = clamp((far - size) / (size * 3), 0, 1);
    // `withDelay` lets the movement a letter is in run on until its turn comes, so a change in mid-air never stalls.
    letter.x.set(withDelay(wait, withSpring(spot.x, TRAVEL)));
    letter.y.set(withDelay(wait, withSpring(spot.y, TRAVEL)));
    letter.back.set(withDelay(wait, withSequence(withTiming(depth, STEP_BACK), withTiming(0, STEP_FORWARD))));
  };

  const order = [...now.keys()].sort((a, b) => now[a].y - now[b].y || now[a].x - now[b].x);
  const turn = from.map((_, i) => order.indexOf(i) * Math.min(12, 130 / from.length));
  const letters: Letter[] = [];

  from.forEach((letter, i) => {
    const j = source.indexOf(i);
    if (j >= 0) {
      letter.gone = false;
      letter.sunk.set(withSpring(0, RISE));
      send(letter, to[j], now[i], turn[i]);
    } else if (joins[i] >= 0) {
      // It lands exactly on its twin, and is taken away once nobody can tell.
      letter.gone = true;
      send(letter, to[joins[i]], now[i], turn[i]);
    } else {
      letter.gone = true;
      letter.sunk.set(withDelay(turn[i] * 0.6, withSpring(1, SINK)));
    }
    letters.push(letter);
  });
  to.forEach((spot, j) => {
    if (source[j] >= 0) return;
    const parent = splits[j];
    if (parent >= 0) {
      const twin = make(spot, now[parent].x, now[parent].y, from[parent].sunk.get());
      twin.sunk.set(withSpring(0, RISE));
      // At first it goes along with the other as if they were one, and only then turns off to its own place.
      const other = to[source.indexOf(parent)];
      send(twin, other, now[parent], turn[parent]);
      send(twin, spot, now[parent], turn[parent] + SPLIT);
      letters.push(twin);
    } else {
      const fresh = make(spot, spot.x, spot.y, 1);
      fresh.sunk.set(withDelay(110 + j * Math.min(14, 170 / to.length), withSpring(0, RISE)));
      letters.push(fresh);
    }
  });
  return letters;
}

let count = 0;
function make(spot: Spot, x: number, y: number, sunk: number): Letter {
  return { id: count++, spot, gone: false, x: makeMutable(x), y: makeMutable(y), sunk: makeMutable(sunk), back: makeMutable(0) };
}

function halt({ x, y, sunk, back }: Letter) {
  [x, y, sunk, back].forEach(cancelAnimation);
}

type FlyingProps = { letter: Letter; face: Face; size: number; font: TextStyle; color: string };

const Flying = memo(function Flying({ letter, face, size, font, color }: FlyingProps) {
  const { x, y, sunk, back } = letter;
  // The window is as tall as the line, tails of letters included. Its lower edge is the slot: it closes up to the
  // baseline as a letter begins to sink, so a "y" loses its tail first and everything goes down through one line.
  const tail = face.line - face.baseline - size * 0.015;
  const deep = face.baseline + 1;
  const shut = (s: number) => {
    'worklet';
    return tail * Math.min(1, Math.max(0, s) * 5);
  };
  const window = useAnimatedStyle(() => ({
    opacity: 1 - 0.62 * back.value,
    transform: [{ translateX: x.value }, { translateY: y.value - shut(sunk.value) }, { scale: 1 - 0.14 * back.value }],
  }));
  const glyph = useAnimatedStyle(() => ({ transform: [{ translateY: shut(sunk.value) + deep * sunk.value }] }));
  const side = size * SIDE;
  return (
    <Animated.View style={[styles.window, { left: -side, top: -side, height: face.line + side, paddingTop: side, paddingHorizontal: side }, window]}>
      <Animated.View style={glyph}>
        <Text maxFontSizeMultiplier={LARGEST} style={[styles.text, font, { color, width: letter.spot.width }]}>
          {letter.spot.char}
        </Text>
      </Animated.View>
    </Animated.View>
  );
});

type Facts = Face & { scale: number; widths: Map<string, number> };
/** What has been measured for each face. A text that comes back costs nothing. */
const facts = new Map<string, Facts>();

/** Out of sight, sets the parts of a text that haven't been measured yet, and writes down how wide they are. */
function Ruler({ text, face, font }: { text: string; face: string; font: TextStyle }) {
  const known = facts.get(face);
  const missing = toMeasure(text).filter((part) => !known?.widths.has(part));
  const [, done] = useState('');
  const refs = useRef(new Map<string, HostInstance>()).current;
  const id = useId();
  // A child's layout effect runs before its parent's, so the widths are there when the parent asks.
  useLayoutEffect(() => {
    if (!missing.length) return;
    const rect = (part: string) => refs.get(part)?.getBoundingClientRect();
    const scale = (rect(id)?.width ?? 0) / 100 || 1;
    const line = rect(`${id} line`);
    const entry = facts.get(face) ?? { line: 0, baseline: 0, scale, widths: new Map<string, number>() };
    if (line) {
      entry.line = line.height / scale;
      entry.baseline = ((rect(`${id} baseline`)?.bottom ?? line.bottom) - line.top) / scale;
    }
    entry.scale = scale;
    for (const part of missing) entry.widths.set(part, (rect(part)?.width ?? 0) / scale);
    facts.set(face, entry);
    done(face + text);
  });

  if (!missing.length) return null;
  const keep = (name: string) => (node: HostInstance | null) => void (node ? refs.set(name, node) : refs.delete(name));
  return (
    <View pointerEvents="none" style={[styles.away, ltr]} aria-hidden importantForAccessibility="no-hide-descendants">
      <View style={styles.ruler}>
        <View ref={keep(id)} style={styles.hundred} />
        <View style={styles.baseline}>
          <Text ref={keep(`${id} line`)} maxFontSizeMultiplier={LARGEST} style={[styles.text, font]}>
            x
          </Text>
          <View ref={keep(`${id} baseline`)} collapsable={false} />
        </View>
        {missing.map((part) => (
          // A space at the end would be dropped, or hang outside the measured width.
          <Text key={part} ref={keep(part)} maxFontSizeMultiplier={LARGEST} numberOfLines={1} style={[styles.part, font]}>
            {part.replace(/ /g, '\u00a0')}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** The least that Android draws without cutting into tall letters. */
const LEADING = 1.15;
const LARGEST = 1.4;
/** Room around a flying letter, for the parts of an "f" or a "j" that stick out of its own width. */
const SIDE = 0.2;

/** No bounce anywhere: type arrives. A letter that is held up by others has to look heavy, not springy. */
const TRAVEL = spring(0.5, 1);
const SINK = spring(0.34, 1);
const RISE = spring(0.44, 1);
/** How long two letters that split travel as one. Long enough to be on the move, too short to be off course. */
const SPLIT = 80;
const STEP_BACK = { duration: 130, easing: Easing.out(Easing.quad) };
const STEP_FORWARD = { duration: 260, easing: Easing.inOut(Easing.quad) };
/** By now the last letter has been standing still for a while. */
const REST = 1100;

const styles = StyleSheet.create({
  text: { includeFontPadding: false },
  window: { position: 'absolute', overflow: 'hidden' },
  away: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', opacity: 0 },
  ruler: { width: 9999, alignItems: 'flex-start' },
  hundred: { position: 'absolute', width: 100, height: 1 },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  part: { position: 'absolute', left: 0, top: 0, includeFontPadding: false },
});
