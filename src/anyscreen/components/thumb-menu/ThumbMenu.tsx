import { useRef, useState } from 'react';
import { type HostInstance, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { type Box, buzz, clamp, cover, type IconName, ltr, mouse, Overlay, progress, shadows, Slab, spring, springs, useBack, useHover, useMeasure, useRefold, useTheme } from '../../foundation';
import { Action } from './Action';
import { CORNER, heightOf, PAD, ROW, rowAt, rowUp, shapeAt } from './card';
import { Key, RIM } from './Key';
import { Picked } from './Picked';

export type ThumbMenuAction = {
  key: string;
  /** One or two words. */
  label: string;
  /** A second, smaller line, for example "From your camera". */
  detail?: string;
  icon: IconName;
  onPress: () => void;
};

export type ThumbMenuProps = {
  /** On the button. A plus turns into the cross by itself. */
  icon?: IconName;
  /** Three to six. The first is the lowest, nearest to the thumb. */
  actions: readonly ThumbMenuAction[];
  /** The corner it is in. The icons stand above the button, and the words on the side of the page. */
  side?: 'right' | 'left';
  /** Read out by VoiceOver and TalkBack, for example "Add to the notebook". */
  label: string;
  /** The width of the button. */
  size?: number;
  haptics?: boolean;
  /** Put it in its corner here, for example `{ position: 'absolute', right: 24, bottom: 24 }`. */
  style?: StyleProp<ViewStyle>;
};

/**
 * A round button in the corner that a card of actions grows out of. Press, slide and let go in one movement, or tap to
 * open and tap to choose. The icon that was picked drops into the button and stays there for a moment.
 */
export function ThumbMenu({ icon = 'plus', actions, side = 'right', label, size = 64, haptics = true, style }: ThumbMenuProps) {
  const theme = useTheme();
  const measure = useMeasure();
  const { over, hover } = useHover();
  const button = useRef<HostInstance>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<IconName | null>(null);

  const right = side === 'right';
  const count = actions.length;
  const height = heightOf(count);
  /** Follows from the longest words. */
  const width = useSharedValue(220);

  const unfold = useSharedValue(0);
  const turned = useSharedValue(0);
  const press = useSharedValue(0);
  const pointed = useSharedValue(-1);
  /** Where the light under the finger lies, from the first row upwards, and how much of it there is. */
  const light = useSharedValue(0);
  const lit = useSharedValue(0);
  const picked = useSharedValue(-1);
  const flight = useSharedValue(0);
  const back = useSharedValue(0);
  /** The finger has been out of the button, so coming back to it means no. */
  const left = useSharedValue(false);
  const active = useSharedValue(false);

  const show = () => {
    setOpen(true);
    measure(button, setBox);
  };
  const unmount = () => {
    setBox(null);
    setChosen(null);
  };

  const unroll = () => {
    'worklet';
    picked.value = -1;
    flight.value = 0;
    back.value = 0;
    turned.value = withSpring(1, springs.snap);
    unfold.value = withSpring(1, OUT);
  };
  /** Everything goes back into the button. With a row, the button waits for its icon first. */
  const fold = (row: number) => {
    'worklet';
    pointed.value = -1;
    lit.value = withSpring(0, springs.track);
    unfold.value = withSpring(0, IN, (home) => {
      if (home && row < 0) scheduleOnRN(unmount);
    });
    if (row < 0) {
      turned.value = withSpring(0, springs.snap);
      return;
    }
    picked.value = row;
    flight.value = withSpring(1, DROP, (landed) => {
      if (landed && haptics) buzz('land');
    });
    // By then the icon covers the button, which can have its colour back.
    turned.value = withDelay(COVERED, withTiming(0, { duration: 60 }));
    back.value = withDelay(STAY, withSpring(1, springs.settle, (rested) => {
      if (rested) scheduleOnRN(unmount);
    }));
  };
  const close = () => {
    setOpen(false);
    scheduleOnUI(fold, -1);
  };
  const choose = (i: number) => {
    setOpen(false);
    setChosen(actions[i].icon);
    scheduleOnUI(fold, i);
    actions[i].onPress();
  };

  const point = (x: number, y: number) => {
    'worklet';
    if (Math.hypot(x, y) > size * 0.6) left.value = true;
    const now = rowAt(right ? -x : x, -y, count, width.value, size);
    if (now >= 0) {
      // It leans towards the finger inside its row, and hurries when it changes rows.
      const inside = clamp((-y - rowUp(now, size)) / ROW, -0.5, 0.5);
      const to = now * ROW + inside * LEAN;
      light.value = lit.value < 0.05 ? to : withSpring(to, GLIDE);
    }
    if (now === pointed.value) return;
    pointed.value = now;
    lit.value = withSpring(now < 0 ? 0 : 1, springs.track);
    if (haptics) buzz('tick');
  };
  const letGo = () => {
    'worklet';
    if (!active.value) return;
    active.value = false;
    press.value = withSpring(0, springs.settle);
    if (pointed.value >= 0) scheduleOnRN(choose, pointed.value);
    else if (left.value) scheduleOnRN(close);
  };

  // The same finger that pressed the button goes on to choose, so this one lasts until it is lifted.
  const pan = usePanGesture({
    minDistance: 0,
    shouldCancelWhenOutside: false,
    onBegin: () => {
      active.value = true;
      left.value = false;
      press.value = withSpring(1, springs.track);
      unroll();
      scheduleOnRN(show);
      if (haptics) buzz('notch');
    },
    onUpdate: (e) => point(e.x - size / 2, e.y - size / 2),
    onFinalize: () => letGo(),
  });

  const middle = box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 };
  // Once it is open, every touch on the screen is about the menu. One on the button or beside the card closes it.
  const anywhere = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      active.value = true;
      left.value = true;
      if (Math.hypot(e.x - middle.x, e.y - middle.y) < size / 2) press.value = withSpring(1, springs.track);
      point(e.x - middle.x, e.y - middle.y);
    },
    onUpdate: (e) => point(e.x - middle.x, e.y - middle.y),
    onFinalize: () => letGo(),
  });
  const above = useHoverGesture({ onUpdate: (e) => point(e.x - middle.x, e.y - middle.y) });
  const both = useSimultaneousGestures(anywhere, above);
  useBack(open, close);
  useRefold(open, close);

  const veil = useAnimatedStyle(() => ({ opacity: progress(unfold.value, 0, 1) }));
  const card = useAnimatedStyle(() => {
    const at = shapeAt(unfold.value, width.value, height, size);
    return {
      width: at.width,
      height: at.height,
      // Behind an icon that was picked it is gone before it gets home. The icon is what becomes the button.
      opacity: picked.value < 0 ? 1 : progress(unfold.value, 0.12, 0.5),
      borderRadius: at.corner,
      transform: [{ translateX: right ? at.outer - at.width : -at.outer }, { translateY: -at.foot - at.height }],
    };
  });
  // It leaves the button in the button's colour and turns into paper on the way.
  const paint = useAnimatedStyle(() => ({ opacity: picked.value < 0 ? 1 - progress(unfold.value, 0.02, 0.4) : 0 }));
  const glow = useAnimatedStyle(() => ({ opacity: lit.value, transform: [{ translateY: -light.value }, { scale: 0.97 + 0.03 * lit.value }] }));
  useAnimatedReaction(
    () => count,
    () => {
      pointed.value = -1;
    },
    [count],
  );

  return (
    <View style={[{ width: size, height: size }, style]}>
      <GestureDetector gesture={pan}>
        <View
          ref={button}
          collapsable={false}
          accessible
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={() => {
            scheduleOnUI(unroll);
            show();
          }}
          {...hover}
          style={[styles.button, box && styles.hidden]}
        >
          <Key icon={icon} size={size} turned={turned} press={press} over={over} />
        </View>
      </GestureDetector>
      {box ? (
        <Overlay modal={open}>
          <GestureDetector gesture={mouse ? both : anywhere}>
            <View style={[StyleSheet.absoluteFill, ltr, !open && styles.through]}>
              <Animated.View style={[cover, { backgroundColor: theme.scrim }, veil]} />
              <View style={[styles.middle, { left: middle.x, top: middle.y }]}>
                <Animated.View style={[styles.card, { backgroundColor: theme.raised, boxShadow: theme.dark ? RIM : shadows.raised }, card]}>
                  <Animated.View style={[styles.glow, { backgroundColor: theme.press }, glow]} />
                  <View style={[styles.sheet, right ? styles.right : styles.left, { height }]}>
                    <View
                      accessibilityRole="menu"
                      onLayout={(e) => {
                        width.value = e.nativeEvent.layout.width;
                      }}
                      style={styles.rows}
                    >
                      {actions.map((action, i) => (
                        <Action
                          key={action.key}
                          i={i}
                          icon={action.icon}
                          label={action.label}
                          detail={action.detail}
                          right={right}
                          open={unfold}
                          pointed={pointed}
                          picked={picked}
                          onPress={() => choose(i)}
                        />
                      ))}
                    </View>
                  </View>
                  <Animated.View style={[StyleSheet.absoluteFill, styles.through, paint]}>
                    <Slab />
                  </Animated.View>
                </Animated.View>
                <View style={{ position: 'absolute', left: -size / 2, top: -size / 2 }}>
                  <Key icon={icon} size={size} turned={turned} press={press} over={over} />
                  <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={[StyleSheet.absoluteFill, styles.through]} />
                </View>
                <Picked icon={chosen} rest={icon} size={size} row={picked} flight={flight} back={back} />
              </View>
            </View>
          </GestureDetector>
        </Overlay>
      ) : null}
    </View>
  );
}

/** Out of the button with a little swing. */
const OUT = spring(0.4, 0.78);
/** Back into it without one. */
const IN = spring(0.32, 1);
/** The light on its way to another row. */
const GLIDE = spring(0.22, 0.9);
/** The icon lands as the card closes behind it. */
const DROP = spring(0.4, 0.72);
/** After this many ms it lies over the button. */
const COVERED = 200;
/** How long the button shows what was picked, in ms. */
const STAY = 900;
/** How far the light follows a finger inside a row. */
const LEAN = 8;

const styles = StyleSheet.create({
  button: { flex: 1, userSelect: 'none' },
  hidden: { opacity: 0 },
  through: { pointerEvents: 'none' },
  middle: { position: 'absolute', width: 0, height: 0 },
  card: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  glow: { position: 'absolute', left: PAD, right: PAD, bottom: PAD, height: ROW, borderRadius: CORNER - PAD },
  /** As wide as the words want, whatever the card's own width is at the moment. */
  sheet: { position: 'absolute', bottom: 0, width: 320, justifyContent: 'flex-end' },
  right: { right: 0, alignItems: 'flex-end' },
  left: { left: 0, alignItems: 'flex-start' },
  rows: { flexDirection: 'column-reverse', paddingVertical: PAD, minWidth: 190 },
});
