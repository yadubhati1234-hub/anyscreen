import { type ReactElement, type ReactNode, useCallback, useEffect, useRef } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { buzz, clamp, gradient, Icon, type IconName, ltr, mix, progress, readableOn, resist, spring, springs, unresist, useDragged, useTheme } from '../../foundation';
import { decidingPoint, type Verdict, verdict } from './verdict';

export type SwipeSide = {
  /** Read out as an action on the row, for example "Archive". */
  label: string;
  /** The name of an icon, or your own in `theme.onSlab`, about 26 points. */
  icon: IconName | ReactElement;
  /** Runs when the movement is over: the row has gone and the gap has closed, or it is back in its place. */
  onAct: () => void;
  /** The row comes back instead of leaving. For things like "Mark as read". */
  keeps?: boolean;
  /** `bad` for what throws the row away. The theme's colour unless you say. */
  tone?: 'main' | 'good' | 'bad';
};

export type SwipeRowProps = {
  /** Uncovered by pulling the row to the left. */
  right?: SwipeSide;
  /** Uncovered by pulling the row to the right. */
  left?: SwipeSide;
  /** Set this on a row you put back: it opens a gap and slides in from the side it left by. */
  comesFrom?: 'left' | 'right';
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A row that slides aside. What lies under it is grey until letting go would do something, and then takes the theme's colour. */
export function SwipeRow({ right, left, comesFrom, haptics = true, style, children }: SwipeRowProps) {
  const theme = useTheme();
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  /** 1 is full height, 0 is closed. */
  const gap = useSharedValue(comesFrom ? 0 : 1);
  const held = useSharedValue(false);
  /** The side it was pulled to first, since the finger came down. */
  const first = useSharedValue(0);
  const from = useSharedValue(0);
  const will = useSharedValue<Verdict>(0);
  /** Where the icon is: 0 in the middle of the gap, 1 beside the row's edge. */
  const hop = useSharedValue(comesFrom ? 1 : 0);

  const arriving = useRef(!!comesFrom);
  const latest = useRef({ right, left });
  useEffect(() => {
    latest.current = { right, left };
  });
  const act = useCallback((side: Verdict) => {
    (side < 0 ? latest.current.right : latest.current.left)?.onAct();
  }, []);

  const hasRight = !!right;
  const hasLeft = !!left;
  const keepsRight = !!right?.keeps;
  const keepsLeft = !!left?.keeps;

  const go = (side: Verdict, velocity: number) => {
    'worklet';
    if (side && !(side < 0 ? keepsRight : keepsLeft)) {
      // The threshold calls it gone just before it stops, so the gap closes without a pause.
      x.value = withSpring(side * (width.value + BEYOND), { ...springs.settle, velocity, overshootClamping: true, energyThreshold: 0.03 }, (out) => {
        if (held.value) return;
        if (!out) scheduleOnRN(act, side);
        else gap.value = withSpring(0, { ...springs.settle, overshootClamping: true }, () => scheduleOnRN(act, side));
      });
      return;
    }
    will.value = 0;
    x.value = withSpring(0, { ...HOME, velocity, energyThreshold: 1e-5 }, () => {
      if (!held.value) hop.value = 0;
      if (side) scheduleOnRN(act, side);
    });
  };

  const letGo = (velocity: number) => {
    'worklet';
    if (!held.value) return;
    held.value = false;
    go(will.value, velocity);
  };

  const { ref, drag } = useDragged();
  const pan = usePanGesture({
    // Lets a browser scroll the page from a row. The detector's own prop for it is lost on every update.
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    activeOffsetX: [-8, 8],
    failOffsetY: [-8, 8],
    onBegin: () => {
      if (gap.value < 1) return;
      held.value = true;
      cancelAnimation(x);
      if (!will.value) hop.value = withSpring(0, springs.snap);
    },
    onActivate: (e) => {
      first.value = 0;
      scheduleOnRN(drag);
      const free = x.value < 0 ? hasRight : hasLeft;
      from.value = (free ? x.value : unresist(x.value, GIVE)) - e.translationX;
    },
    onUpdate: (e) => {
      if (!held.value) return;
      const pull = from.value + e.translationX;
      const free = pull < 0 ? hasRight : hasLeft;
      x.value = free ? pull : resist(pull, GIVE);
      // Thrown back from one side it is on its way home, so on the other only the place counts.
      if (!first.value && Math.abs(pull) > 24) first.value = Math.sign(pull);
      const home = first.value !== 0 && Math.sign(pull) !== first.value;
      const now = free ? verdict(pull, home ? 0 : e.velocityX, decidingPoint(width.value), will.value) : 0;
      if (now === will.value) return;
      will.value = now;
      hop.value = withSpring(now ? 1 : 0, now ? springs.pop : springs.snap);
      if (haptics) buzz('notch');
    },
    onDeactivate: (e) => {
      if (e.canceled) will.value = 0;
      letGo(e.canceled ? 0 : e.velocityX);
    },
    onFinalize: () => letGo(0),
  });

  const measured = (e: LayoutChangeEvent) => {
    const { layout } = e.nativeEvent;
    width.value = layout.width;
    height.value = layout.height;
    if (!arriving.current) return;
    arriving.current = false;
    x.value = (comesFrom === 'left' ? -1 : 1) * layout.width;
    gap.value = withSpring(1, springs.snap);
    x.value = withDelay(120, withSpring(0, HOME, () => { hop.value = 0; }));
  };

  const slot = useAnimatedStyle(() => ({ height: gap.value === 1 ? 'auto' : height.value * gap.value }));
  // Hidden when the row is home, or a dark hairline would show between two rows.
  const bed = useAnimatedStyle(() => ({ opacity: (x.value < -0.5 && hasRight) || (x.value > 0.5 && hasLeft) ? 1 : 0 }));
  const sure = useAnimatedStyle(() => ({ opacity: clamp(hop.value * 1.3, 0, 1) }));
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const paint = (side?: SwipeSide) => (!side?.tone || side.tone === 'main' ? theme.slab : theme[side.tone]);
  const [ofRight, ofLeft] = [paint(right), paint(left)];
  const colour = useAnimatedStyle(() => ({ backgroundColor: x.value < 0 ? ofRight : ofLeft }));

  const actions = [right && { name: 'right', label: right.label }, left && { name: 'left', label: left.label }];
  const actByName = (name: string) => {
    hop.value = withSpring(1, springs.pop);
    go(name === 'right' ? -1 : 1, 0);
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        ref={ref}
        accessible
        accessibilityActions={actions.filter((a) => !!a)}
        onAccessibilityAction={(e) => actByName(e.nativeEvent.actionName)}
        style={[styles.slot, style, slot]}
      >
        <View onLayout={measured}>
          <Animated.View style={[styles.fill, ltr, { backgroundColor: theme.press }, bed]}>
            <Animated.View style={[styles.fill, colour, sure]} />
            {right ? <Mark side={-1} icon={right.icon} ink={right.tone && right.tone !== 'main' ? readableOn(ofRight) : theme.onSlab} x={x} hop={hop} /> : null}
            {left ? <Mark side={1} icon={left.icon} ink={left.tone && left.tone !== 'main' ? readableOn(ofLeft) : theme.onSlab} x={x} hop={hop} /> : null}
          </Animated.View>
          <Animated.View style={[{ backgroundColor: theme.ground }, row]}>
            {children}
            <View style={[styles.fill, ltr]}>
              {right ? <View style={[styles.cast, styles.castRight, CAST_RIGHT]} /> : null}
              {left ? <View style={[styles.cast, styles.castLeft, CAST_LEFT]} /> : null}
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

type MarkProps = { side: -1 | 1; icon: SwipeSide['icon']; ink: string; x: SharedValue<number>; hop: SharedValue<number> };

/** The icon in the gap. It takes up a third of it until it is full size, then waits in the middle until it hops. */
function Mark({ side, icon, ink, x, hop }: MarkProps) {
  const { quiet } = useTheme();
  const sure = useAnimatedStyle(() => ({ opacity: clamp(hop.value * 1.3, 0, 1) }));
  const unsure = useAnimatedStyle(() => ({ opacity: 1 - clamp(hop.value * 1.3, 0, 1) }));
  const pose = useAnimatedStyle(() => {
    const open = Math.max(0, x.value * side);
    // It rises as it hops, so it is largest halfway, and lands a little flat where the spring overshoots.
    const air = 1 + 0.22 * Math.sin(Math.PI * hop.value);
    return {
      opacity: progress(open, 8, 36),
      transform: [{ translateX: side * mix(open / 2, open - BESIDE, hop.value) }, { scale: progress(open, 0, 72) * air }],
    };
  });
  return (
    <Animated.View style={[styles.mark, side < 0 ? styles.markRight : styles.markLeft, pose]}>
      {typeof icon === 'string' ? (
        <>
          <Animated.View style={unsure}><Icon name={icon} size={25} color={quiet} /></Animated.View>
          <Animated.View style={[styles.over, sure]}><Icon name={icon} size={25} weight={2.2} color={ink} /></Animated.View>
        </>
      ) : icon}
    </Animated.View>
  );
}

/** Straight to its place. Past it, the colour on the other side would flash along the edge of the screen. */
const HOME = spring(0.38, 1);
/** How far a row gives on a side that has no action. */
const GIVE = 28;
/** From the row's edge to the middle of the icon, once it has hopped. */
const BESIDE = 36;
/** How far past the screen a row goes when it leaves, so that it takes the icon with it. */
const BEYOND = 90;

const CAST_RIGHT = gradient('linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0) 100%)');
const CAST_LEFT = gradient('linear-gradient(270deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 100%)');

const styles = StyleSheet.create({
  slot: { overflow: 'hidden', userSelect: 'none' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' },
  over: { position: 'absolute' },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
  markRight: { right: -24 },
  markLeft: { left: -24 },
  cast: { position: 'absolute', top: 0, bottom: 0 },
  castRight: { left: '100%', width: 14 },
  castLeft: { right: '100%', width: 14 },
});
