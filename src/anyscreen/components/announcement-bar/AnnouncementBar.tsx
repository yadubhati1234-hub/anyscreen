import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, isDark, mod, play, Press, project, spring, springs, tabular, type, useHover, useInsets, useTheme } from '../../foundation';
import { timeLeft } from './left';

export type Announcement = {
  text: string;
  /** Counts down to this moment, in milliseconds since 1970, after the text. */
  until?: number;
  /** Runs when it is pressed. */
  onPress?: () => void;
};

export type AnnouncementBarProps = {
  /** One of them, or a few that take turns. */
  items: readonly Announcement[];
  /** Milliseconds each one stays. 0 leaves it to the finger. */
  every?: number;
  /** Gives it a cross. The page moves up first, then this runs. */
  onClose?: () => void;
  closeLabel?: string;
  /** Reaches up behind the clock and the battery. For a bar at the very top of the screen. */
  edge?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const LINE = 48;
const TURN = spring(0.5, 0.9);

/** News in one line at the top. Several take turns like the faces of a drum, and closing it gives its place back to the page. */
export function AnnouncementBar({ items, every = 5000, onClose, closeLabel = 'Close', edge = true, haptics = true, style }: AnnouncementBarProps) {
  const theme = useTheme();
  const insets = useInsets();
  const top = edge ? insets.top : 0;
  const sides = edge ? insets : { left: 0, right: 0 };
  const hidden = theme.dark && isDark(theme.gloss);
  const [ground, ink] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];

  /** Counts on for ever, so that the last one is followed by the first without rolling back. */
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const turn = useSharedValue(0);
  const start = useSharedValue(0);
  const gone = useSharedValue(0);
  const many = items.length > 1;
  useEffect(() => {
    turn.value = withSpring(at, TURN);
  }, [at, turn]);
  useEffect(() => {
    if (!many || !every || held) return;
    const id = setTimeout(() => setAt(at + 1), every);
    return () => clearTimeout(id);
  }, [many, every, held, at]);

  const settle = (to: number) => {
    setHeld(false);
    if (to !== at && haptics) play('tick');
    if (to === at) turn.value = withSpring(at, springs.settle);
    else setAt(to);
  };
  const pan = usePanGesture({
    enabled: many,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: () => {
      start.value = turn.value;
      scheduleOnRN(setHeld, true);
    },
    onUpdate: (e) => {
      turn.value = start.value - e.translationX / STROKE;
    },
    onDeactivate: (e) => {
      const to = Math.round(start.value - (e.translationX + project(e.velocityX) * 0.3) / STROKE);
      const from = Math.round(start.value);
      scheduleOnRN(settle, Math.max(from - 1, Math.min(from + 1, to)));
    },
  });

  const close = () => {
    if (haptics) play('tick');
    gone.value = withSpring(1, spring(0.42, 1), (over) => {
      if (over && onClose) scheduleOnRN(onClose);
    });
  };
  const bar = useAnimatedStyle(() => ({ height: (LINE + top) * (1 - Math.min(1, gone.value)) }));
  // It goes up with its lower edge, instead of being rubbed out from below.
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: -(LINE + top) * Math.min(1, gone.value) }] }));

  const now = items[mod(at, items.length)];
  const { over, hover } = useHover();
  return (
    <Animated.View style={[styles.bar, bar, style]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.face, { height: LINE + top, paddingTop: top, paddingLeft: sides.left, paddingRight: sides.right, backgroundColor: ground }, face]}>
          <Press
            accessibilityRole={now?.onPress ? 'button' : 'text'}
            accessibilityLabel={now?.text}
            accessibilityLiveRegion="polite"
            accessibilityActions={many ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
            onAccessibilityAction={(e) => setAt(at + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
            {...hover}
            disabled={!now?.onPress}
            onPress={now?.onPress}
            style={styles.drum}
          >
            {[at - 1, at, at + 1].map((i) => {
              const item = items[mod(i, items.length)];
              return item && (many || i === at) ? <Side key={i} i={i} turn={turn} item={item} ink={ink} over={over} /> : null;
            })}
          </Press>
          {onClose ? (
            <Press accessibilityLabel={closeLabel} hitSlop={14} onPress={close} style={styles.close}>
              <Icon name="close" size={16} color={ink} weight={2.5} />
            </Press>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

/** One face of the drum. A quarter turn away it stands on edge. */
function Side({ i, turn, item, ink, over }: { i: number; turn: SharedValue<number>; item: Announcement; ink: string; over: SharedValue<number> }) {
  // Under a mouse the arrow sets out.
  const goes = useAnimatedStyle(() => ({ transform: [{ translateX: 4 * over.value }] }));
  const style = useAnimatedStyle(() => {
    const angle = (Math.max(-1, Math.min(1, i - turn.value)) * Math.PI) / 2;
    return { opacity: Math.max(0, Math.cos(angle) * 1.6 - 0.6), transform: [{ translateY: Math.sin(angle) * LINE * 0.62 }, { scaleY: Math.max(0.01, Math.cos(angle)) }] };
  });
  return (
    <Animated.View style={[styles.side, style]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[type.smallLabel, styles.text, { color: ink }]}>
        {item.text}
      </Text>
      {item.until ? <Left until={item.until} ink={ink} /> : null}
      {item.onPress ? <Animated.View style={goes}><Icon name="arrow-right" size={16} color={ink} weight={2.4} /></Animated.View> : null}
    </Animated.View>
  );
}

function Left({ until, ink }: { until: number; ink: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <Text maxFontSizeMultiplier={1.2} style={[type.smallLabel, tabular, { color: ink }]}>
      {timeLeft(until - now)}
    </Text>
  );
}

/** How far a finger goes for one turn. */
const STROKE = 150;

const styles = StyleSheet.create({
  bar: { overflow: 'hidden' },
  face: { flexDirection: 'row', alignItems: 'center', userSelect: 'none' },
  drum: { flex: 1, height: LINE },
  side: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 20 },
  text: { flexShrink: 1 },
  close: { width: 52, height: LINE, alignItems: 'center', justifyContent: 'center' },
});
