import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { alpha, buzz, cover, gradient, nearest, progress, rubber, springs, useBack, useInsets, useTheme } from '../../foundation';
import type { BottomSheetProps } from './BottomSheet';
import { GrabBar } from './GrabBar';
import { LED, ledAfter, share } from './handover';
import { useStepBack } from './SheetBackground';
import { SheetContext, useSheetList } from './SheetContext';
import { land, toHeights } from './stops';

const WORDS = {
  expand: 'Expand',
  collapse: 'Collapse',
  close: 'Close',
  stop: (part: number) => `${Math.round(part * 100)}% of the screen`,
};

type SheetProps = BottomSheetProps & {
  modal: boolean;
  still: boolean;
  background: SharedValue<number> | null;
  /** Counts how often it was thrown out while `open` stayed true. Each time it comes back up. */
  refused: number;
  /** It has left the screen. */
  onOut: () => void;
};

/** What `BottomSheet` draws over the page while it is open or on its way out. */
export function Sheet({
  open,
  onClose,
  onOut,
  label,
  stops,
  initialStop = 0,
  modal,
  dismissible = modal,
  still,
  background,
  refused,
  header,
  footer,
  onSettle,
  height,
  haptics = true,
  words,
  style,
  ref,
  children,
}: SheetProps) {
  const theme = useTheme();
  const insets = useInsets();
  const say = { ...WORDS, ...words };

  const [screen, setScreen] = useState(0);
  /** On a tablet or a computer it doesn't stretch, and stands in the middle. */
  const [side, setSide] = useState(0);
  const [natural, setNatural] = useState(0);
  const [foot, setFoot] = useState(insets.bottom);
  const [stop, setStop] = useState(initialStop);

  const most = screen - insets.top;
  const heights = stops ? (screen ? toHeights(stops, screen, most) : []) : natural ? [natural] : [];
  const places = dismissible ? [0, ...heights] : heights;
  const lowest = heights[0] ?? 0;
  const top = heights[heights.length - 1] ?? 0;

  /** Where the finger or a spring has the sheet's upper edge, counted from the bottom of the screen. */
  const pull = useSharedValue(0);
  /** Below this it resists. Nowhere at first, so that it can come up from under the edge. */
  const floor = useSharedValue(-FAR);
  const rise = useDerivedValue(() => rubber(pull.value, floor.value, top, GIVE));
  /** The stop it is at or on its way to, and the one it would go to if it were let go now. */
  const bound = useSharedValue(0);
  const aim = useSharedValue(0);
  const leaving = useSharedValue(false);
  const dragged = useSharedValue(false);
  const speed = useSharedValue(0);
  const list = useSheetList();

  const rested = (to: number) => {
    const i = heights.indexOf(to);
    setStop(i);
    onSettle?.(i);
  };

  const settle = (to: number, velocity: number) => {
    'worklet';
    bound.value = to;
    aim.value = to;
    leaving.value = to === 0;
    // When it closes it is aimed below the edge, so that it leaves with speed instead of creeping out.
    pull.value = withSpring(to || -FAR / 100, { ...springs.sheet, velocity }, (finished) => {
      if (!finished || to === 0) return;
      list.led.value = 0;
      scheduleOnRN(rested, to);
    });
  };

  const placed = useRef(false);
  const target = heights[Math.min(stop, heights.length - 1)];
  useEffect(() => {
    if (!target) return;
    if (still && !placed.current) {
      pull.value = target;
      bound.value = target;
      aim.value = target;
    } else {
      scheduleOnUI(settle, open ? target : 0, 0);
    }
    placed.current = true;
    // Only when it opens or closes, or when its stops change. The finger sets everything else in motion.
  }, [open, places.join(), refused]);

  useAnimatedReaction(
    () => leaving.value && pull.value <= 0,
    (is, was) => {
      if (is && !was) scheduleOnRN(onOut);
    },
  );

  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    failOffsetX: [-12, 12],
    onBegin: () => {
      cancelAnimation(pull);
      leaving.value = false;
      dragged.value = false;
      speed.value = 0;
      if (!dismissible) floor.value = Math.max(floor.value, Math.min(lowest, pull.value));
      list.led.value = Math.min(list.led.value, LED);
    },
    onActivate: () => {
      dragged.value = true;
    },
    onUpdate: (e) => {
      const both = list.touched.value && list.reach.value > 0;
      const part = both ? share(e.changeY, top - pull.value, list.at.value) : { list: 0, sheet: e.changeY };
      list.at.value -= part.list;
      list.led.value = ledAfter(part.sheet, list.led.value);
      pull.value -= part.sheet;
      // Once the list moves, the sheet has arrived.
      if (part.list && pull.value >= top) bound.value = top;
      const next = nearest(pull.value, places);
      if (next !== aim.value) {
        aim.value = next;
        if (haptics) buzz('notch');
      }
    },
    onDeactivate: (e) => {
      if (!e.canceled) speed.value = e.velocityY;
    },
    onFinalize: () => {
      // The throw belongs to whichever of the two would have moved next.
      const lists = list.touched.value && share(Math.sign(speed.value), top - pull.value, list.at.value).list !== 0;
      const throwUp = lists ? 0 : -speed.value;
      list.led.value = lists ? 0 : FAR;
      list.thrown.value = lists ? speed.value : 0;
      list.touched.value = false;
      // A tap only stopped it for a moment, so it carries on to where it was going.
      settle(dragged.value ? land(pull.value, throwUp, places) : bound.value, throwUp);
    },
  });

  const snapTo = (i: number) => scheduleOnUI(settle, heights[i], 0);
  useImperativeHandle(ref, () => ({ snapTo }));
  const close = dismissible ? onClose : undefined;
  useBack(open && modal, () => close?.());

  const last = heights.length - 1;
  const onBar = stop < last ? () => snapTo(stop + 1) : last > 0 ? () => snapTo(0) : () => close?.();
  const barDoes = stop < last ? say.expand : last > 0 ? say.collapse : say.close;
  const actions = heights.map((h, i) => ({ label: say.stop(h / screen), run: () => snapTo(i) }));
  if (close) actions.push({ label: say.close, run: close });

  const bend = useDerivedValue(() => withSpring(Math.sign(aim.value - bound.value), springs.snap));
  const up = useDerivedValue(() => (lowest ? progress(rise.value, 0, lowest) : 0));
  useAnimatedReaction(
    () => rise.value,
    (now) => {
      if (height) height.value = Math.max(0, now);
    },
  );

  // A modal sheet pushes the page back, and a sheet that belongs to the page goes back with it.
  const nothing = useSharedValue(0);
  const behind = useStepBack(modal ? nothing : (background ?? nothing));
  useAnimatedReaction(
    () => up.value,
    (now, before) => {
      if (modal && background) background.value += now - (before ?? 0);
    },
  );
  useEffect(
    () => () => {
      if (modal && background) scheduleOnUI(stepForward, background, up);
    },
    [],
  );

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -rise.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: up.value }));
  const stay = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(rise.value, lowest) - foot }] }));
  const passed = useAnimatedStyle(() => ({ opacity: progress(list.at.value, 0, FADE) }));
  const fade = (degrees: number) => gradient(`linear-gradient(${degrees}deg, ${theme.raised}, ${alpha(theme.raised, 0)})`);

  return (
    <Animated.View
      pointerEvents="box-none"
      onLayout={(e) => {
        setScreen(e.nativeEvent.layout.height);
        setSide(Math.max(0, (e.nativeEvent.layout.width - insets.left - insets.right - WIDEST) / 2));
      }}
      style={[StyleSheet.absoluteFill, KEPT, behind]}
    >
      {/* The page has left a black strip under the clock. */}
      {modal && open && background ? <StatusBar barStyle="light-content" animated /> : null}
      {modal ? (
        <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[cover, { backgroundColor: theme.scrim }, dim]}>
          <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      {screen ? (
        <GestureDetector gesture={pan}>
          <Animated.View
            pointerEvents={open ? 'auto' : 'none'}
            onAccessibilityEscape={close}
            onLayout={(e) => setNatural(e.nativeEvent.layout.height - BELOW)}
            style={[styles.sheet, { left: insets.left + side, right: insets.right + side, height: stops && top + BELOW, maxHeight: most + BELOW }, slide, style]}
          >
            <View style={[styles.face, { backgroundColor: theme.raised, boxShadow: theme.dark ? RIM : undefined }]}>
              <GrabBar bend={bend} label={`${label}. ${barDoes}`} actions={actions} onPress={onBar} />
              {header}
              <View style={[styles.body, { flexGrow: stops ? 1 : 0, paddingBottom: foot }]}>
                <SheetContext.Provider value={{ pan, list, foot }}>{children}</SheetContext.Provider>
                <Animated.View style={[styles.fade, { top: 0 }, fade(180), passed]} />
              </View>
              <View style={{ height: BELOW }} />
              {footer ? (
                <Animated.View
                  onLayout={(e) => setFoot(e.nativeEvent.layout.height)}
                  style={[styles.footer, { paddingBottom: insets.bottom, backgroundColor: theme.raised }, stay]}
                >
                  <View style={[styles.fade, { top: -FADE }, fade(0)]} />
                  {footer}
                </Animated.View>
              ) : null}
            </View>
          </Animated.View>
        </GestureDetector>
      ) : null}
    </Animated.View>
  );
}

/** Takes back what a sheet that was removed while open had pushed the page. */
function stepForward(background: SharedValue<number>, up: SharedValue<number>) {
  'worklet';
  background.value -= up.value;
}

/** In a browser, the part of the sheet below the edge could be scrolled into view by the Tab key, and the whole page with it. */
const KEPT = Platform.OS === 'web' ? ({ overflow: 'clip' } as object) : null;
/** Further than any sheet goes. */
const FAR = 1e4;
const WIDEST = 600;
/** How far it gives beyond its ends, however hard it is pulled. */
const GIVE = 48;
/** How much more sheet there is below the screen's edge, so that pulling it up never shows a gap. */
const BELOW = 120;
/** Over this height the content fades out where it passes behind the header or the footer. */
const FADE = 24;
/** A black sheet over a black page has no shadow to stand out by. Light catches its edge instead. */
const RIM = 'inset 0px 1px 0px rgba(255,255,255,0.16)';

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderCurve: 'continuous',
    boxShadow: '0px 0px 0px 0.5px rgba(16,18,24,0.06), 0px -2px 6px rgba(16,18,24,0.05), 0px -18px 48px -8px rgba(16,18,24,0.22)',
  },
  face: { flex: 1, overflow: 'hidden', borderTopLeftRadius: 32, borderTopRightRadius: 32, borderCurve: 'continuous' },
  body: { flexShrink: 1 },
  footer: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 8 },
  fade: { position: 'absolute', left: 0, right: 0, height: FADE, pointerEvents: 'none' },
});
