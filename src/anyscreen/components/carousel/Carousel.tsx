import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { type ImageSourcePropType, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fling, heardAs, Icon, type IconName, mouse, play, Press, project, rubber, shadows, spring, steppedBy, useDragged, useHover, useTheme } from '../../foundation';
import { PageDots } from './PageDots';

export type CarouselProps<T> = {
  items: readonly T[];
  keyOf: (item: T) => string;
  /** What a screen reader says for it. */
  labelOf: (item: T) => string;
  /** Fills the card. Put a `CarouselPhoto` in it for a photo that moves behind its frame. */
  renderItem: (item: T, index: number) => ReactNode;
  index: number;
  onIndex: (index: number) => void;
  /** How much of the next card looks in at the side. */
  peek?: number;
  gap?: number;
  /** The row of dots below. A tap on one goes there. */
  dots?: boolean;
  haptics?: boolean;
  /** Give it a height, or room to grow. */
  style?: StyleProp<ViewStyle>;
};

type Place = { at: SharedValue<number>; i: number; width: number };
const Card = createContext<Place | null>(null);
const TURN = spring(0.46, 0.92);

/** One card at a time, with the next one looking in. */
export function Carousel<T>({ items, keyOf, labelOf, renderItem, index, onIndex, peek = 28, gap = 12, dots = true, haptics = true, style }: CarouselProps<T>) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const last = items.length - 1;
  const here = Math.min(last, Math.max(0, index));
  const at = useSharedValue(here);
  const start = useSharedValue(0);
  const speed = useRef(0);
  useEffect(() => {
    at.value = still ? here : fling(here, { ...TURN, velocity: speed.current });
    speed.current = 0;
  }, [here, still, at]);

  const card = width - 2 * peek;
  const step = card + gap;
  const land = (to: number, velocity: number) => {
    if (to === here) {
      at.value = fling(here, { ...TURN, velocity });
      return;
    }
    if (haptics) play('notch');
    speed.current = velocity;
    onIndex(to);
  };
  const { ref, drag } = useDragged();
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: () => {
      scheduleOnRN(drag);
      cancelAnimation(at);
      start.value = at.value;
    },
    onUpdate: (e) => {
      at.value = rubber(start.value - e.translationX / step, 0, last, 0.35);
    },
    onDeactivate: (e) => {
      const now = start.value - e.translationX / step;
      // A flick goes one on from where the finger let go, never through the whole row.
      const to = Math.round(now - Math.max(-0.6, Math.min(0.6, project(e.velocityX) / step)));
      scheduleOnRN(land, Math.min(last, Math.max(0, to)), -e.velocityX / step);
    },
  });
  const go = (to: number) => {
    if (to < 0 || to > last || to === here) return;
    if (haptics) play('notch');
    onIndex(to);
  };
  // What looks in at either side can be tapped.
  const tap = useTapGesture({
    maxDistance: 8,
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    onDeactivate: (e) => {
      if (e.canceled) return;
      if (e.x < peek) scheduleOnRN(go, here - 1);
      else if (e.x > width - peek) scheduleOnRN(go, here + 1);
    },
  });
  const hand = useExclusiveGestures(pan, tap);
  const { over, hover } = useHover();
  return (
    <View {...hover} style={[styles.all, style]}>
      <GestureDetector gesture={hand}>
        <View
          ref={ref}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={items[here] ? labelOf(items[here]) : undefined}
          {...heardAs({ text: `${here + 1} of ${items.length}` })}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          {...steppedBy((e) => onIndex(Math.min(last, Math.max(0, here + (e.nativeEvent.actionName === 'increment' ? 1 : -1)))))}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={styles.window}
        >
          {width ? items.map((item, i) => (Math.abs(i - here) > 2 ? null : (
            <Frame key={keyOf(item)} at={at} i={i} width={card} step={step} left={peek}>
              {renderItem(item, i)}
            </Frame>
          ))) : null}
        </View>
      </GestureDetector>
      {/* Nobody swipes with a mouse. */}
      {mouse ? <Arrow icon="chevron-left" over={over} on={here > 0} style={{ left: peek + 12 }} onPress={() => go(here - 1)} /> : null}
      {mouse ? <Arrow icon="chevron-right" over={over} on={here < last} style={{ right: peek + 12 }} onPress={() => go(here + 1)} /> : null}
      {dots ? <PageDots count={items.length} at={at} onPick={go} style={styles.dots} /> : null}
    </View>
  );
}

type ArrowProps = { icon: IconName; over: SharedValue<number>; on: boolean; style: ViewStyle; onPress: () => void };

/** To the next one, for as long as the mouse is over the cards. */
function Arrow({ icon, over, on, style, onPress }: ArrowProps) {
  const theme = useTheme();
  const seen = useAnimatedStyle(() => ({ opacity: on ? over.value : 0 }), [on]);
  return (
    <Animated.View aria-hidden pointerEvents={on ? 'box-none' : 'none'} style={[styles.arrow, style, seen]}>
      <Press focusable={false} disabled={!on} onPress={onPress} style={[styles.key, { backgroundColor: theme.raised }]}>
        <Icon name={icon} size={20} weight={2.2} color={theme.ink} />
      </Press>
    </Animated.View>
  );
}

function Frame({ at, i, width, step, left, children }: Place & { step: number; left: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const off = i - at.value;
    const far = Math.min(1, Math.abs(off));
    // It gets smaller towards the middle card, so that the gap stays the same.
    return { transform: [{ translateX: off * step - (Math.sign(off) * far * 0.06 * width) / 2 }, { scale: 1 - 0.06 * far }] };
  });
  return (
    <Card value={{ at, i, width }}>
      <Animated.View style={[styles.card, { width, left }, style]}>{children}</Animated.View>
    </Card>
  );
}

export type CarouselPhotoProps = {
  source: ImageSourcePropType;
  /** How far it lags behind its card, as a share of the card's width. 0 fixes it to the card. */
  depth?: number;
  style?: StyleProp<ViewStyle>;
};

/** A photo that is wider than its card and moves behind it, like a view past a window frame. */
export function CarouselPhoto({ source, depth = 0.16, style }: CarouselPhotoProps) {
  const place = useContext(Card);
  if (!place) throw new Error('CarouselPhoto belongs inside a Carousel.');
  const { at, i, width } = place;
  const spare = width * depth;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(-1, Math.min(1, at.value - i)) * spare }] }));
  return (
    <View style={[styles.photo, style]}>
      <Animated.Image source={source} resizeMode="cover" accessible={false} style={[styles.wide, { left: -spare, width: width + 2 * spare }, move]} />
    </View>
  );
}

const styles = StyleSheet.create({
  all: { flexGrow: 1 },
  window: { flex: 1, overflow: 'hidden', userSelect: 'none' },
  card: { position: 'absolute', top: 0, bottom: 0 },
  arrow: { position: 'absolute', top: '38%' },
  key: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', boxShadow: shadows.raised },
  dots: { alignSelf: 'center', marginTop: 20 },
  photo: { flex: 1, overflow: 'hidden', borderRadius: 24 },
  wide: { position: 'absolute', top: 0, height: '100%' },
});
