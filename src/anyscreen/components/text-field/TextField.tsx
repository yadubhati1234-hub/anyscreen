import { type ComponentRef, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  type HostInstance,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextInputProps,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { alpha, fling, Icon, type IconName, mix, play, Press, readableOn, Roll, roomFor, spring, springs, useHover, useTheme } from '../../foundation';
import { fill, Spinner } from '../../foundation/kit';
import { Hint } from './Hint';
import { Eye, Suffix } from './Marks';
import { Ruler } from './Ruler';
import { reach, remaining, TICK_ROOM } from './fold';
import { Stroke } from './Stroke';
import { DOT, Veil } from './Veil';

export type TextFieldProps = Omit<TextInputProps, 'style' | 'value' | 'onChangeText' | 'secureTextEntry' | 'defaultValue' | 'accessibilityLabel'> & {
  /** What belongs in it: "Email". It stands where the text will be, and moves up when there is some. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** One quiet line under the field, for what the label can't say. */
  hint?: string;
  /** What is wrong and how to put it right. Takes the place of the hint. */
  error?: string | null;
  /** Your check has passed. The line under the text closes up and becomes a tick. */
  valid?: boolean;
  /** For passwords: dots, and an eye to look at what is behind them. */
  secure?: boolean;
  /** How many lines a `multiline` field grows to before it scrolls. */
  maxLines?: number;
  icon?: IconName;
  /** Follows right behind the text: " kg", ".anyscreen.dev". */
  suffix?: string;
  size?: 'large' | 'small';
  /** `line` is large type on the page. `box` lies on a ground of its own, for forms with several fields. */
  look?: 'line' | 'box';
  /** Your check is still running, such as whether a name is free. Shown in a `box`. */
  checking?: boolean;
  /** A key that empties a `box` while somebody types in it. */
  clearable?: boolean;
  /** What a screen reader calls the eye. */
  words?: { show: string; hide: string; clear?: string };
  haptics?: boolean;
  /** The input itself, to call `focus()` on. */
  ref?: Ref<ComponentRef<typeof TextInput>>;
  style?: StyleProp<ViewStyle>;
};

/** Large type on the page with a line under it. The line is as long as what is written, and folds into a tick when it is right. */
export function TextField({
  label,
  value,
  onChangeText,
  hint,
  error,
  valid = false,
  secure = false,
  multiline = false,
  maxLines = 5,
  maxLength,
  placeholder,
  icon,
  suffix,
  look = 'line',
  checking = false,
  clearable = false,
  size = look === 'box' ? 'small' : 'large',
  words = ENGLISH,
  haptics = true,
  editable = true,
  onFocus,
  onBlur,
  ref,
  style,
  ...input
}: TextFieldProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const zoom = Math.min(1.4, useWindowDimensions().fontScale);
  const box = look === 'box';
  const { text: face, small } = box ? BOX : SIZES[size];
  const line = face.lineHeight * zoom;
  const head = (box ? 17 : 21) * zoom;

  const root = useRef<HostInstance>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => field.current!);

  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState({ width: 0, lines: 1 });
  const [after, setAfter] = useState(0);
  const [bare, setBare] = useState(false);
  /** The eye was pressed: first the letters are measured, then they turn. */
  const [veil, setVeil] = useState<'measuring' | 'turning' | null>(null);

  const empty = value === '';
  const wrong = !!error;
  const right = valid && !wrong && !empty;
  const inset = icon ? small + 19 : 0;
  // Room for the tick is kept from the start, so that the text never has to move over for it.
  const room = Math.max(0, width - inset - (secure ? EYE - 8 : 0) - TICK_ROOM - (suffix ? after : 0));
  const tail = suffix && !empty ? after : 0;
  const end = reach({ typing: focused, wrong, right }, Math.min(text.width, room) + tail, room + tail);
  const lines = multiline ? Math.min(maxLines, text.lines) : 1;

  const up = useSharedValue(empty ? 0 : 1);
  const lineLeft = useSharedValue(0);
  const lineRight = useSharedValue(0);
  const fold = useSharedValue(right ? 1 : 0);
  const heavy = useSharedValue(0);
  const rest = useSharedValue(right ? 0 : 1);
  const shake = useSharedValue(0);
  const hinted = useSharedValue(0);
  const tall = useSharedValue(line);
  /** Where the finger came down, from the left of the text. */
  const touch = useRef(0);

  const raised = focused || !empty;
  useEffect(() => {
    up.value = withSpring(raised ? 1 : 0, springs.snap);
  }, [raised, up]);

  const placed = useRef(false);
  useEffect(() => {
    if (!width) return;
    // A field that starts out filled in is simply there.
    lineRight.value = placed.current ? withSpring(end, focused ? REACH : springs.snap) : end;
    placed.current = true;
  }, [end, width, focused, lineRight]);
  const start = () => {
    if (fold.value > 0.5 || lineRight.value > 1) return;
    lineLeft.value = touch.current;
    lineRight.value = touch.current;
    lineLeft.value = withSpring(0, springs.track);
    lineRight.value = withSpring(end, REACH);
  };

  const ready = useRef(right);
  useEffect(() => {
    if (ready.current === right) return;
    ready.current = right;
    fold.value = withSpring(right ? 1 : 0, right ? FOLD : springs.snap);
    rest.value = withTiming(right ? 0 : 1, { duration: 220 });
    if (right && haptics) play('notch');
  }, [right, fold, rest, haptics]);

  const told = useRef<string | null | undefined>(null);
  useEffect(() => {
    heavy.value = withSpring(wrong ? 1 : 0, springs.snap);
    if (error && error !== told.current) {
      if (!still) shake.value = fling(0, SHAKE);
      if (haptics) play('refuse');
      AccessibilityInfo.announceForAccessibility(`${label}: ${error}`);
    }
    told.current = error;
  }, [error]);

  const asking = focused && empty;
  useEffect(() => {
    // The label has to be out of the way first.
    hinted.value = asking ? withDelay(110, withTiming(1, { duration: 140 })) : 0;
  }, [asking, hinted]);
  useEffect(() => {
    tall.value = withSpring(lines * line, springs.snap);
  }, [lines, line, tall]);

  const block = useAnimatedStyle(() => ({ height: head + tall.value + GAP, transform: box ? [] : [{ translateX: shake.value * 8 }] }));
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * 8 }] }));
  const lit = useDerivedValue(() => withTiming(focused || wrong ? 1 : 0, { duration: 140 }));
  const ring = useAnimatedStyle(() => ({ opacity: lit.value }));
  const labelled = useAnimatedStyle(() => ({
    transform: [
      { translateX: mix(inset, box ? inset : 0, up.value) },
      { translateY: mix(box ? head / 2 + 1 : head, 0, up.value) },
      { scale: mix(1, small / face.fontSize, up.value) },
    ],
  }));
  const { over, hover } = useHover();
  const ground = useAnimatedStyle(() => ({ opacity: rest.value }));
  const near = useAnimatedStyle(() => ({ opacity: rest.value * over.value }));
  const asked = useAnimatedStyle(() => ({ opacity: hinted.value }));

  const turn = () => {
    setBare(!bare);
    if (empty || still || text.width > room) setVeil(null);
    else if (!veil) setVeil('measuring');
  };
  const covered = secure && (veil === 'measuring' ? bare : !bare);
  // A light accent on a white page is too faint for a line this thin.
  const pen = !theme.dark && readableOn(theme.slab) !== '#ffffff' ? theme.ink : theme.slab;
  const ink = editable ? theme.ink : theme.quiet;
  const left = remaining(value.length, maxLength);
  const typed = { ...face, color: ink } satisfies TextStyle;

  return (
    <View
      ref={root}
      {...(editable ? hover : null)}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - (box ? 2 * PAD : 0))}
      // Only looks at the touch, and leaves it to the field.
      onStartShouldSetResponderCapture={(e) => {
        const { pageX } = e.nativeEvent;
        root.current?.measureInWindow((x) => {
          touch.current = Math.min(Math.max(0, pageX - x - inset - (box ? PAD : 0)), room);
        });
        return false;
      }}
      style={style}
    >
      <Animated.View style={box ? [styles.box, { backgroundColor: fill(theme) }, shaken] : null}>
        {box ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ring, { borderColor: wrong ? theme.bad : pen, backgroundColor: theme.dark ? undefined : theme.raised, boxShadow: `0px 0px 0px 4px ${wrong ? alpha(theme.bad, 0.12) : theme.wash}` }, ring]} /> : null}
      <Animated.View style={block}>
        <Pressable accessible={false} tabIndex={-1} disabled={!editable} onPress={() => field.current?.focus()} style={[StyleSheet.absoluteFill, box ? styles.reach : null]} />
        <Animated.Text
          aria-hidden
          pointerEvents="none"
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
          style={[face, styles.label, { width: width - inset, color: theme.quiet }, labelled]}
        >
          {label}
        </Animated.Text>
        {icon ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: box ? (head + line + GAP - small - 7) / 2 - 2 : head + (line - small - 7) / 2 }}>
            <Icon name={icon} size={small + 7} color={box ? theme.quiet : ink} />
          </View>
        ) : null}
        {width ? (
          <View style={[styles.text, { left: inset, top: head, width: room, bottom: GAP }]}>
            <Ruler text={covered ? DOT.repeat([...value].length) : value} style={face} room={multiline ? room : undefined} onSize={(w, n) => setText({ width: w, lines: n })} />
            {placeholder ? (
              <Animated.Text aria-hidden pointerEvents="none" numberOfLines={1} maxFontSizeMultiplier={1.4} style={[face, styles.over, { color: theme.faint }, asked]}>
                {placeholder}
              </Animated.Text>
            ) : null}
            <TextInput
              cursorColor={pen}
              selectionColor={pen}
              {...input}
              ref={field}
              accessibilityLabel={label}
              accessibilityHint={error || hint}
              aria-invalid={wrong}
              value={value}
              onChangeText={onChangeText}
              multiline={multiline}
              maxLength={maxLength}
              editable={editable}
              secureTextEntry={covered}
              caretHidden={veil === 'turning'}
              maxFontSizeMultiplier={1.4}
              scrollEnabled={multiline ? text.lines > maxLines : undefined}
              onFocus={(e) => {
                setFocused(true);
                start();
                onFocus?.(e);
              }}
              onBlur={(e) => {
                setFocused(false);
                touch.current = 0;
                onBlur?.(e);
              }}
              style={[typed, multiline ? null : styles.single, styles.input, WEB, { height: lines * line }, veil === 'turning' ? styles.clear : null]}
            />
            {veil ? (
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
                <Veil text={value} hidden={!bare} style={face} color={ink} onReady={() => setVeil('turning')} onDone={() => setVeil(null)} />
              </View>
            ) : null}
          </View>
        ) : null}
        {suffix ? (
          <Suffix text={suffix} style={face} shown={!empty} at={inset + Math.min(text.width, room)} top={head + (lines - 1) * line} onWidth={setAfter} />
        ) : null}
        {secure ? (
          <Press accessibilityLabel={bare ? words.hide : words.show} onPress={turn} style={[styles.eye, { top: box ? (head + line + GAP - EYE) / 2 : head + (line - EYE) / 2 }]}>
            <Eye shut={!bare} color={theme.quiet} />
          </Press>
        ) : null}
        {box ? (
          <End top={(head + line + GAP) / 2} right={secure ? EYE - 6 : 0} state={checking ? 'checking' : wrong ? 'wrong' : right ? 'right' : clearable && focused && !empty ? 'typing' : null} clear={words.clear ?? 'Clear'} onClear={() => { onChangeText(''); field.current?.focus(); }} />
        ) : (
          <>
        <Animated.View style={[styles.ground, { backgroundColor: theme.line }, ground]} />
        <Animated.View style={[styles.ground, { backgroundColor: theme.faint }, near]} />
        <View pointerEvents="none" style={[styles.stroke, { left: inset }]}>
          <Stroke left={lineLeft} right={lineRight} fold={fold} heavy={heavy} rise={GAP + face.lineHeight * 0.27 * zoom} color={pen} wrong={theme.bad} />
        </View>
          </>
        )}
      </Animated.View>
      </Animated.View>
      <View style={[styles.under, box ? styles.underBox : null]}>
        <Hint text={error || hint || ''} wrong={wrong} line={20 * zoom} />
        {left === null ? null : <Roll text={String(left)} value={left} size={15} color={left === 0 ? theme.ink : theme.quiet} style={{ width: roomFor(String(left), 15) }} />}
      </View>
    </View>
  );
}

/** What a box says at its end: still looking, wrong, right, or a key to empty it. */
function End({ state, top, right, clear, onClear }: { state: 'checking' | 'wrong' | 'right' | 'typing' | null; top: number; right: number; clear: string; onClear: () => void }) {
  const theme = useTheme();
  if (!state) return null;
  return (
    <Animated.View key={state} entering={FadeIn.duration(140)} pointerEvents={state === 'typing' ? 'auto' : 'none'} style={[styles.end, { top: top - 22, right: right - 10 }]}>
      {state === 'checking' ? (
        <Spinner size={18} color={theme.tint} />
      ) : state === 'wrong' ? (
        <Icon name="alert" size={22} color={theme.bad} />
      ) : state === 'right' ? (
        <View style={[styles.tick, { backgroundColor: theme.slab }]}>
          <Icon name="check" size={14} weight={3} color={theme.onSlab} />
        </View>
      ) : (
        <Press accessibilityLabel={clear} onPress={onClear} style={styles.clearing}>
          <View style={[styles.tick, { backgroundColor: theme.press }]}>
            <Icon name="close" size={13} weight={2.6} color={theme.quiet} />
          </View>
        </Press>
      )}
    </Animated.View>
  );
}

const ENGLISH = { show: 'Show password', hide: 'Hide password' };

/** In a box the label shrinks further, so that both lines fit where one stood. */
const BOX = { text: { fontSize: 17, lineHeight: 24, fontWeight: '400', letterSpacing: -0.25, includeFontPadding: false }, small: 12.5 } as const satisfies { text: TextStyle; small: number };
const PAD = 16;

const SIZES = {
  large: { text: { fontSize: 28, lineHeight: 36, fontWeight: '500', letterSpacing: -0.6, includeFontPadding: false }, small: 15 },
  small: { text: { fontSize: 20, lineHeight: 28, fontWeight: '500', letterSpacing: -0.35, includeFontPadding: false }, small: 14 },
} as const satisfies Record<string, { text: TextStyle; small: number }>;

/** Between the text and the line. */
const GAP = 7;
const EYE = 44;
/** The line keeps up with someone typing: slower than the letters appear, faster than the next one. */
const REACH = spring(0.24, 1);
/** Slow enough that the line is seen to close up before it folds. */
const FOLD = spring(0.5, 0.8);
/** One shake of the head: there, back and a last small one. */
const SHAKE = { ...spring(0.22, 0.26), velocity: 34 };
/** A browser's own outline and scroll bar. */
const WEB = Platform.OS === 'web' ? ({ outlineStyle: 'none', resize: 'none', overflow: 'hidden' } as object) : null;

const styles = StyleSheet.create({
  box: { borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: PAD, paddingTop: 9, paddingBottom: 3 },
  ring: { borderRadius: 16, borderCurve: 'continuous', borderWidth: 1.5 },
  reach: { top: -9, bottom: -3, left: -PAD, right: -PAD },
  end: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  clearing: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  underBox: { marginTop: 6, marginHorizontal: PAD },
  label: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  text: { position: 'absolute' },
  over: { position: 'absolute', left: 0, top: 0 },
  input: { padding: 0, paddingTop: 0, paddingBottom: 0, margin: 0, borderWidth: 0, backgroundColor: 'transparent', textAlignVertical: 'top' },
  // On iOS a line height pushes the text of a one-line field off its middle.
  single: { lineHeight: undefined, textAlignVertical: 'center' },
  clear: { color: 'transparent' },
  clip: { overflow: 'hidden' },
  eye: { position: 'absolute', right: -10, width: EYE, height: EYE, alignItems: 'center', justifyContent: 'center' },
  ground: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth * 2 },
  stroke: { position: 'absolute', bottom: 1, height: 0, width: 0 },
  under: { flexDirection: 'row', gap: 12, marginTop: 9 },
});
