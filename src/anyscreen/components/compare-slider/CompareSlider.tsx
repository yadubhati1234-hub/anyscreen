import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, fling, heardAs, Icon, ltr, mix, play, project, rubber, spring, springs, steppedBy, type, unresist, useHover } from '../../foundation';
import { fitted, hung, type LabelBox, slim, stretched } from './line';

export type CompareSliderProps = {
  /** Where the line stands, as a share of the width: at 0 you see all of `after`, at 1 all of `before`. Leave it out and it keeps its own. */
  value?: number;
  defaultValue?: number;
  /** Called for every hundredth it passes, also while it coasts. */
  onChange?: (value: number) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (value: number) => void;
  /** The picture on the left of the line, and the one on the right. Each fills the whole slider, so both have to be the same size. */
  before: ReactNode;
  after: ReactNode;
  /** What each picture is. Words get a small dark plate. Anything else is shown as it is, and gets smaller where the line leaves it no room. */
  beforeLabel?: ReactNode;
  afterLabel?: ReactNode;
  /** Smaller print below a label. It keeps its size, keeps clear of the line, and goes when it no longer fits. */
  beforeNote?: ReactNode;
  afterNote?: ReactNode;
  /** Where the labels stand: how far from the sides, and from the top or from the bottom. */
  labels?: { side?: number; top?: number; bottom?: number };
  /** Read out by VoiceOver and TalkBack, for example "The harbour, then and now". */
  label: string;
  /** How a value is read out. "40% before" unless you say. */
  describe?: (value: number) => string;
  haptics?: boolean;
  /** Give it a size here. It fills what it gets. */
  style?: StyleProp<ViewStyle>;
};

/** Two pictures of the same thing on top of each other, and a line you move between them. */
export function CompareSlider({
  value,
  defaultValue = 0.5,
  onChange,
  onSettle,
  before,
  after,
  beforeLabel,
  afterLabel,
  beforeNote,
  afterNote,
  labels = {},
  label,
  describe = (v) => `${Math.round(v * 100)}% ${typeof beforeLabel === 'string' ? beforeLabel : 'before'}`,
  haptics = true,
  style,
}: CompareSliderProps) {
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const [shown, setShown] = useState(value ?? defaultValue);
  const { side = 16 } = labels;

  /** The line, as a share of the width. Below 0 and above 1 it is being pulled past an edge. */
  const at = useSharedValue(shown);
  const pulled = useSharedValue(shown);
  const last = useSharedValue(0);
  const held = useSharedValue(0);
  const byUser = useSharedValue(false);
  /** Runs after the line. How far it is behind says how fast the line goes, and lets the handle fill out again slowly. */
  const wake = useSharedValue(shown);
  useAnimatedReaction(
    () => at.value,
    (now) => {
      wake.value = withSpring(now, WAKE);
    },
  );

  const reported = useRef(shown);
  const passed = (hundredths: number, user: boolean) => {
    const next = hundredths / 100;
    setShown(next);
    if (!user || next === reported.current) return;
    reported.current = next;
    onChange?.(next);
  };
  const rested = (hundredths: number) => {
    passed(hundredths, true);
    onSettle?.(hundredths / 100);
  };
  const hit = () => {
    if (haptics) play('stop');
  };
  useAnimatedReaction(
    () => Math.round(clamp(at.value, 0, 1) * 100),
    (next, previous) => {
      if (previous !== null && next !== previous) scheduleOnRN(passed, next, byUser.value);
    },
  );
  useAnimatedReaction(
    () => at.value < -0.001 || at.value > 1.001,
    (outside, was) => {
      if (outside && was === false && byUser.value) scheduleOnRN(hit);
    },
  );

  // Follow `value` when the app changes it, but not when it is our own change coming back.
  useLayoutEffect(() => {
    if (value === undefined || value === reported.current) return;
    reported.current = value;
    byUser.value = false;
    at.value = withSpring(value, springs.sheet);
  }, [value, at, byUser]);

  const give = width ? GIVE / width : 0;
  const send = (to: number, velocity: number) => {
    'worklet';
    byUser.value = true;
    at.value = fling(to, { ...COAST, velocity }, (finished) => {
      if (finished) scheduleOnRN(rested, Math.round(to * 100));
    });
  };

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    // @ts-expect-error Missing from the types. Lets a browser scroll the page from here.
    touchAction: 'pan-y',
    onBegin: () => {
      cancelAnimation(at);
      byUser.value = true;
      held.value = withSpring(1, springs.track);
      const inside = clamp(at.value, 0, 1);
      pulled.value = inside + unresist(at.value - inside, give);
    },
    onActivate: (e) => {
      last.value = e.translationX;
    },
    onUpdate: (e) => {
      pulled.value += (e.translationX - last.value) / width;
      last.value = e.translationX;
      at.value = rubber(pulled.value, 0, 1, give);
    },
    onDeactivate: (e) => {
      const speed = e.canceled ? 0 : e.velocityX / width;
      send(clamp(at.value + project(speed, 0.994), 0, 1), speed);
    },
    onFinalize: () => {
      held.value = withSpring(0, springs.settle);
      // Caught past an edge and let go again without a move.
      if (at.value < 0 || at.value > 1) send(clamp(at.value, 0, 1), 0);
    },
  });
  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error As above.
    touchAction: 'pan-y',
    onActivate: (e) => send(clamp(e.x / width, 0, 1), 0),
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const { over, hover } = useHover();
  const x = useDerivedValue(() => clamp(at.value, 0, 1) * width, [width]);
  // The front picture slides back by as much as its window moves on, so it stands still while its edge moves.
  const cut = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - width }] }), [width]);
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: width - x.value }] }), [width]);
  const pictures = useAnimatedStyle(() => {
    const { scale, shift } = stretched((at.value - clamp(at.value, 0, 1)) * width, width);
    return { transform: [{ translateX: shift }, { scaleX: scale }] };
  }, [width]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const handle = useAnimatedStyle(() => {
    const { wide, tall } = slim((at.value - wake.value) * width);
    const grown = mix(1 + 0.08 * over.value, 1.14, held.value);
    // At the edges the line goes out of sight. The handle stays, because it is what brings the line back.
    const reach = width ? clamp(x.value, EDGE, width - EDGE) : 0;
    return { transform: [{ translateX: reach }, { scaleX: wide * grown }, { scaleY: tall * grown }] };
  }, [width]);

  const nudge = (by: number) => {
    const next = clamp(Math.round((reported.current + by) * 10) / 10, 0, 1);
    if (next === reported.current) return;
    reported.current = next;
    byUser.value = false;
    at.value = withSpring(next, springs.sheet);
    setShown(next);
    onChange?.(next);
    onSettle?.(next);
  };

  return (
    <GestureDetector gesture={gesture}>
      <View
        {...hover}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        {...heardAs({ text: describe(shown) })}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        {...steppedBy((e) => nudge(e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1))}
        onLayout={(e) => setBox(e.nativeEvent.layout)}
        style={[styles.root, ltr, style]}
      >
        {width ? (
          <>
            <Animated.View style={[StyleSheet.absoluteFill, pictures]}>
              <View style={StyleSheet.absoluteFill}>{after}</View>
              <Animated.View style={[styles.window, { width, height }, cut]}>
                <Animated.View style={[{ width, height }, still]}>{before}</Animated.View>
              </Animated.View>
            </Animated.View>
            <Caption x={x} width={width} height={height} {...labels} side={side} label={beforeLabel} note={beforeNote} />
            <Caption x={x} width={width} height={height} {...labels} side={side} label={afterLabel} note={afterNote} right />
            <Animated.View style={[styles.line, line]} />
            <Animated.View style={[styles.handle, handle]}>
              <Icon name="chevron-left" size={17} weight={2.6} color="#17171a" />
              <Icon name="chevron-right" size={17} weight={2.6} color="#17171a" />
            </Animated.View>
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

type CaptionProps = {
  x: SharedValue<number>;
  width: number;
  height: number;
  side: number;
  top?: number;
  bottom?: number;
  right?: boolean;
  label: ReactNode;
  note: ReactNode;
};

const NONE: LabelBox = { width: 0, height: 0 };

/** The words of one side. They make room for the line. */
function Caption({ x, width, height, side, top = 16, bottom, right = false, label, note }: CaptionProps) {
  const [head, setHead] = useState(NONE);
  const [foot, setFoot] = useState(NONE);
  const stands = bottom === undefined ? { top } : { bottom };
  const below = bottom === undefined ? top + head.height : height - bottom;

  const fit = useAnimatedStyle(() => {
    const { scale, opacity } = fitted(right ? width - x.value : x.value, side, head);
    return { opacity, transform: [{ scale }] };
  }, [head, width, side, right]);
  const hang = useAnimatedStyle(() => {
    const { scale } = fitted(right ? width - x.value : x.value, side, head);
    const { left, opacity } = hung(x.value, width, side, head.width * scale, foot.width, right);
    return { opacity, transform: [{ translateX: left }] };
  }, [head, foot, width, side, right]);

  return (
    <>
      {label ? (
        <Animated.View
          onLayout={(e) => setHead(e.nativeEvent.layout)}
          style={[styles.words, stands, right ? { right: side } : { left: side }, { transformOrigin: `${right ? '100%' : '0%'} ${bottom === undefined ? '0%' : '100%'}` }, fit]}
        >
          {typeof label === 'string' ? <Plate>{label}</Plate> : label}
        </Animated.View>
      ) : null}
      {note ? (
        <Animated.View onLayout={(e) => setFoot(e.nativeEvent.layout)} style={[styles.words, { left: 0, top: below + NOTE }, hang]}>
          {typeof note === 'string' ? <Plate>{note}</Plate> : note}
        </Animated.View>
      ) : null}
    </>
  );
}

/** Words on a dark, clear plate, so that they can be read on any picture. */
function Plate({ children }: { children: string }) {
  return (
    <View style={styles.plate}>
      <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.smallLabel, styles.print]}>
        {children}
      </Text>
    </View>
  );
}

/** The furthest the pictures stretch past an edge, in points. */
const GIVE = 34;
/** Slow enough that a throw only loses speed, and loose enough to run a little way into an edge. */
const COAST = { ...spring(0.66, 0.86), energyThreshold: 1e-7 };
const WAKE = spring(0.3, 1);
/** Between the middle of the handle and the side of the picture, at least. */
const EDGE = 24;
const HANDLE = 40;
/** Between a label and its note. */
const NOTE = 10;

const styles = StyleSheet.create({
  root: { overflow: 'hidden', userSelect: 'none', cursor: 'pointer' },
  window: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  line: { position: 'absolute', left: -1, top: -2, bottom: -2, width: 2, backgroundColor: '#ffffff', boxShadow: '0px 0px 6px rgba(0,0,0,0.35)', pointerEvents: 'none' },
  handle: {
    position: 'absolute',
    left: -HANDLE / 2,
    top: '50%',
    marginTop: -HANDLE / 2,
    width: HANDLE,
    height: HANDLE,
    borderRadius: HANDLE / 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: -3,
    backgroundColor: '#ffffff',
    boxShadow: '0px 1px 3px rgba(0,0,0,0.2), 0px 4px 14px rgba(0,0,0,0.22)',
    pointerEvents: 'none',
  },
  words: { position: 'absolute', pointerEvents: 'none' },
  plate: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(16,16,20,0.52)' },
  print: { color: '#ffffff' },
});
