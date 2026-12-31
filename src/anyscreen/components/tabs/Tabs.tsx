import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fling, mouse, play, Press, project, rubber, spring, tabular, useTheme } from '../../foundation';
import { markAt, pushAt, type Spot } from './strip';

export type Tab = {
  key: string;
  label: string;
  /** How many there are of what is on it. Small, after the name. */
  count?: number;
  /** The page. It is built when it first comes near, and then stays. */
  page: ReactNode;
};

export type TabsProps = {
  tabs: readonly Tab[];
  value: string;
  onChange: (key: string) => void;
  /** Size of the names. As large as a heading, they are the heading. */
  size?: number;
  /** Space beside the names at either end. */
  inset?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const PAGE = spring(0.4, 1);

/** Pages next to each other with their names above. The line under the names is on the same rail as the pages: pull one and the other moves. */
export function Tabs({ tabs, value, onChange, size = 17, inset = 20, haptics = true, style }: TabsProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const here = Math.max(0, tabs.findIndex((t) => t.key === value));
  const [width, setWidth] = useState(0);
  const [spots, setSpots] = useState<Spot[]>([]);
  const measured = useRef<Spot[]>([]);
  const [built, setBuilt] = useState(() => new Set([here]));

  const at = useSharedValue(here);
  const start = useSharedValue(0);
  const speed = useRef(0);
  const last = tabs.length - 1;
  useEffect(() => {
    at.value = still ? here : fling(here, { ...PAGE, velocity: speed.current });
    speed.current = 0;
    setBuilt((b) => (b.has(here) ? b : new Set(b).add(here)));
  }, [here, still, at]);

  const near = (side: number) => {
    const i = here + side;
    if (tabs[i]) setBuilt((b) => (b.has(i) ? b : new Set(b).add(i)));
  };
  const land = (to: number, velocity: number) => {
    if (to === here) {
      at.value = fling(here, { ...PAGE, velocity });
      return;
    }
    if (haptics) play('tick');
    speed.current = velocity;
    onChange(tabs[to].key);
  };
  /** The tab a mouse is on. */
  const under = useSharedValue(-1);
  const side = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: () => {
      cancelAnimation(at);
      start.value = at.value;
      side.value = 0;
    },
    onUpdate: (e) => {
      const to = Math.sign(-e.translationX);
      if (to && to !== side.value) {
        side.value = to;
        scheduleOnRN(near, to);
      }
      at.value = rubber(start.value - e.translationX / width, 0, last, 0.3);
    },
    onDeactivate: (e) => {
      const now = start.value - e.translationX / width;
      const from = Math.round(start.value);
      const to = Math.round(now - project(e.velocityX) / width);
      scheduleOnRN(land, Math.min(last, Math.max(0, from - 1, Math.min(from + 1, to))), -e.velocityX / width);
    },
  });

  const push = useDerivedValue(() => pushAt(spots, at.value, width, inset));
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: -push.value }] }));
  const mark = useAnimatedStyle(() => {
    const { x, width: w } = markAt(spots, at.value);
    return { width: w, transform: [{ translateX: x }] };
  });
  const line = Math.max(2, Math.round(size * 0.1));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.all, style]}>
      <View style={[styles.head, KEPT]}>
        <Animated.View accessibilityRole="tablist" style={[styles.row, { paddingHorizontal: inset, gap: size * 1.05 }, row]}>
          {tabs.map((t, i) => (
            <Press
              key={t.key}
              accessibilityRole="tab"
              aria-selected={i === here}
              accessibilityState={{ selected: i === here }}
              accessibilityLabel={t.count === undefined ? t.label : `${t.label}, ${t.count}`}
              hitSlop={{ top: 8, bottom: 4, left: size * 0.5, right: size * 0.5 }}
              onHoverIn={mouse ? () => (under.value = i) : undefined}
              onHoverOut={mouse ? () => (under.value = -1) : undefined}
              onPress={() => {
                near(i - here);
                if (i !== here) land(i, 0);
              }}
              onLayout={(e) => {
                measured.current[i] = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width };
                if (measured.current.filter(Boolean).length === tabs.length) setSpots(measured.current.slice(0, tabs.length));
              }}
              style={[styles.tab, { paddingBottom: size * 0.45 + line, paddingTop: size * 0.4 }]}
            >
              <Name at={at} under={under} i={i} text={t.label} size={size} />
              {t.count === undefined ? null : <Text allowFontScaling={false} style={[tabular, styles.count, { color: theme.quiet, fontSize: Math.max(12, size * 0.5), lineHeight: size * 0.8 }]}>{t.count}</Text>}
            </Press>
          ))}
          <Animated.View pointerEvents="none" style={[styles.mark, { height: line, backgroundColor: theme.slab }, mark]} />
        </Animated.View>
        <View style={[styles.rule, { backgroundColor: theme.line }]} />
      </View>
      <GestureDetector gesture={pan}>
        <View style={[styles.pages, KEPT]}>
          {tabs.map((t, i) => (
            <Page key={t.key} at={at} i={i} width={width} on={i === here}>
              {built.has(i) ? t.page : null}
            </Page>
          ))}
        </View>
      </GestureDetector>
    </View>
  );
}

/** Two copies on top of each other: one tone fades out as the other comes, and no width changes. */
function Name({ at, under, i, text, size }: { at: SharedValue<number>; under: SharedValue<number>; i: number; text: string; size: number }) {
  const theme = useTheme();
  const near = useDerivedValue(() => withTiming(under.value === i ? 0.7 : 0, { duration: 140 }));
  const on = useAnimatedStyle(() => ({ opacity: Math.max(near.value, 1 - Math.min(1, Math.abs(at.value - i))) }));
  const font = { fontSize: size, lineHeight: Math.round(size * 1.25), letterSpacing: -size * (size > 24 ? 0.035 : 0.012), fontWeight: '600' } as const;
  return (
    <View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[font, { color: theme.quiet }]}>{text}</Text>
      <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.2} aria-hidden importantForAccessibility="no" style={[StyleSheet.absoluteFill, font, { color: theme.ink }, on]}>{text}</Animated.Text>
    </View>
  );
}

function Page({ at, i, width, on, children }: { at: SharedValue<number>; i: number; width: number; on: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const off = i - at.value;
    return { transform: [{ translateX: off * width }], display: Math.abs(off) < 1 ? 'flex' : 'none' };
  });
  return (
    <Animated.View accessibilityRole="none" aria-hidden={!on} accessibilityElementsHidden={!on} importantForAccessibility={on ? 'auto' : 'no-hide-descendants'} style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

/** A browser scrolls what is hidden into view when it gets the focus. Clipped, it stays where the tabs put it. */
const KEPT = Platform.OS === 'web' ? ({ overflow: 'clip' } as object) : null;

const styles = StyleSheet.create({
  all: { flex: 1 },
  head: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignSelf: 'flex-start' },
  tab: { flexDirection: 'row', gap: 4 },
  count: { fontWeight: '600' },
  mark: { position: 'absolute', left: 0, bottom: 0 },
  rule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  pages: { flex: 1, overflow: 'hidden' },
});
