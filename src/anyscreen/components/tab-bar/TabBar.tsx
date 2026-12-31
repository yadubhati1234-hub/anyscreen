import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  interpolate,
  ReduceMotion,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { buzz, clamp, Icon, type IconName, ltr, Press, progress, project, rubber, spring, springs, type, useHoverAt, useInsets, useTheme } from '../../foundation';
import { APART, blend, HEIGHT, ICON, labelRoom, type Layout, layOut, type Pages, pagesAfter, shares, tabAt, under } from './places';

export type Tab<K extends string = string> = {
  key: K;
  /** One short word. Shown while the tab is open, and always read out. */
  label: string;
  /** On a 24 point square, drawn twice: once in each colour, with `open` for the one that is showing, which can be a solid icon. */
  icon: (color: string, open: boolean) => ReactNode;
  /** How many things are new there, or `true` for a dot without a number. It leaves when the tab is open. */
  badge?: number | boolean;
};

export type TabBarProps<K extends string = string> = {
  /** Three to five. */
  tabs: readonly Tab<K>[];
  value: K;
  /** Called when a finger lifts off a tab, not while it runs along the bar. */
  onChange: (value: K) => void;
  /** Which page is showing, counted from 0 and in fractions while they move. Drive it from a pager and the marker goes with the pages. */
  position?: SharedValue<number>;
  /** A round key beside the bar, for the one thing people do from everywhere, such as adding a photo. */
  action?: { icon: IconName; label: string; onPress: () => void };
  /** 0 to 1, how far the bar is out of the way below the screen. Drive it from a list, so that reading has the whole page. */
  away?: SharedValue<number>;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A bar that floats over the bottom of the screen, with a marker in the theme's colour that runs from tab to tab. It covers the
 * end of a page, so finish every page that scrolls with `<TabBarSpace />`, or give its list `useTabBarSpace()` as padding.
 */
export function TabBar<K extends string>({ style, action, away, ...props }: TabBarProps<K>) {
  const insets = useInsets();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [labels, setLabels] = useState<Record<string, number>>({});
  const widths = props.tabs.map((t) => labels[t.label] ?? 0);

  const below = under(insets.bottom);
  const drop = useAnimatedStyle(() => ({ transform: [{ translateY: (away ? clamp(away.value, 0, 1) : 0) * (HEIGHT + below + 8) }] }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.place, action ? styles.shared : null, { paddingBottom: below, marginLeft: insets.left, marginRight: insets.right }, style, drop]}>
      <View
        style={[styles.bar, { backgroundColor: theme.raised, boxShadow: theme.dark ? NIGHT : DAY }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <View aria-hidden style={styles.measure}>
          {props.tabs.map(({ key, label }) => (
            <Text
              key={key}
              maxFontSizeMultiplier={1.4}
              onLayout={(e) => {
                const measured = Math.ceil(e.nativeEvent.layout.width);
                setLabels((all) => ({ ...all, [label]: measured }));
              }}
              style={type.smallLabel}
            >
              {label}
            </Text>
          ))}
        </View>
        {/* A new size starts afresh, with everything already in its place. */}
        {width && widths.every(Boolean) ? <Inside key={[width, ...widths].join()} {...props} layouts={layOut(widths, width - 2 * GAP)} /> : null}
      </View>
      {action ? (
        <Press accessibilityLabel={action.label} onPress={action.onPress} style={[styles.action, { backgroundColor: theme.slab, boxShadow: theme.dark ? undefined : UNDER }]}>
          <Icon name={action.icon} size={26} weight={2.1} color={theme.onSlab} />
        </Press>
      ) : null}
    </Animated.View>
  );
}

type InsideProps<K extends string> = Omit<TabBarProps<K>, 'style' | 'action' | 'away'> & { layouts: Layout[] };

function Inside<K extends string>({ tabs, value, onChange, position, haptics = true, layouts }: InsideProps<K>) {
  const { quiet, tint, wash, raised } = useTheme();
  const chosen = Math.max(0, tabs.findIndex((t) => t.key === value));
  const count = tabs.length;
  const steps = tabs.map((_, i) => i);
  const lefts = steps.map((i) => layouts[i].x[i]);
  const rights = steps.map((i) => layouts[i].x[i] + layouts[i].width[i]);
  const middles = steps.map((i) => (lefts[i] + rights[i]) / 2);

  /** The two ends of the marker. Each has its own spring, so it stretches on the way. */
  const left = useSharedValue(lefts[chosen]);
  const right = useSharedValue(rights[chosen]);
  /** How far each tab is open. A tap goes straight from one to the other, without opening those in between. */
  const share = useSharedValue(shares(chosen, count));
  const target = useSharedValue(chosen);
  const pages = useSharedValue<Pages>('here');
  const held = useSharedValue(false);
  const finger = useSharedValue(0);
  const resting = useSharedValue(0);
  /** What was left between the marker and the thing it has begun to follow, and how much of that is still to go. */
  const behind = useSharedValue({ left: 0, right: 0, share: shares(0, count) });
  const loose = useSharedValue(0);

  const follow = (place: number) => {
    'worklet';
    const l = loose.value;
    left.value = interpolate(place, steps, lefts) + behind.value.left * l;
    right.value = interpolate(place, steps, rights) + behind.value.right * l;
    share.value = shares(place, count).map((s, i) => s + behind.value.share[i] * l);
  };
  const take = (place: number) => {
    'worklet';
    behind.value = {
      left: left.value - interpolate(place, steps, lefts),
      right: right.value - interpolate(place, steps, rights),
      share: shares(place, count).map((s, i) => share.value[i] - s),
    };
    loose.value = 1;
    loose.value = withSpring(0, springs.track);
  };
  const send = (to: number, speed = 0) => {
    'worklet';
    cancelAnimation(loose);
    const forward = middles[to] * 2 > left.value + right.value;
    target.value = to;
    pages.value = position && Math.abs(position.value - to) > 0.002 ? 'called' : 'here';
    const lead = speed ? { ...springs.settle, velocity: speed } : springs.snap;
    const trail = speed ? { ...springs.settle, velocity: speed } : LATER;
    left.value = withSpring(lefts[to], forward ? trail : lead);
    right.value = withSpring(rights[to], forward ? lead : trail);
    share.value = withSpring(shares(to, count), springs.snap);
  };

  const sent = useRef(chosen);
  const choose = (i: number) => {
    if (i === sent.current) return;
    sent.current = i;
    onChange(tabs[i].key);
  };
  useLayoutEffect(() => {
    if (chosen === sent.current) return;
    sent.current = chosen;
    scheduleOnUI((to: number) => {
      'worklet';
      // Swiped there: the marker is already on its way with the pages.
      if (position && pages.value === 'here' && Math.abs(position.value - to) < 0.999) target.value = to;
      else send(to);
    }, chosen);
  });

  useAnimatedReaction(
    () => position?.value ?? 0,
    (now, before) => {
      if (!position || before === null || now === before || held.value) return;
      if (pages.value !== 'here') {
        pages.value = pagesAfter(pages.value, now, before, target.value);
        if (pages.value !== 'here') return;
        take(now);
      }
      follow(now);
    },
  );

  const placeOf = (x: number) => {
    'worklet';
    return interpolate(rubber(x, middles[0], middles[count - 1], GIVE), middles, steps);
  };
  useAnimatedReaction(
    () => loose.value,
    () => {
      if (held.value) follow(placeOf(finger.value));
      else if (position && pages.value === 'here') follow(position.value);
    },
  );
  useAnimatedReaction(
    () => (held.value ? clamp(Math.round(placeOf(finger.value)), 0, count - 1) : -1),
    (now, before) => {
      if (haptics && before !== null && now >= 0 && now !== before) buzz('tick');
    },
  );

  const pickUp = () => {
    'worklet';
    if (held.value) return;
    cancelAnimation(left);
    cancelAnimation(right);
    cancelAnimation(share);
    held.value = true;
    take(placeOf(finger.value));
  };
  const start = useSharedValue(0);
  const speed = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      finger.value = start.value = e.x - GAP;
      speed.value = 0;
      resting.value = 0;
      resting.value = withDelay(HOLD, withTiming(1, { duration: 1, reduceMotion: ReduceMotion.Never }, (done) => {
        if (done) pickUp();
      }), ReduceMotion.Never);
    },
    onUpdate: (e) => {
      finger.value = e.x - GAP;
      if (!held.value && Math.abs(finger.value - start.value) > 6) pickUp();
      if (held.value) follow(placeOf(finger.value));
    },
    onDeactivate: (e) => {
      if (held.value && !e.canceled) speed.value = e.velocityX;
    },
    onFinalize: (e) => {
      cancelAnimation(resting);
      const x = finger.value;
      let to = tabAt(x, layouts[target.value]);
      if (held.value) to = clamp(Math.round(placeOf(x + project(speed.value, 0.99))), 0, count - 1);
      else if (e.y < -20 || e.y > HEIGHT + 20) return;
      held.value = false;
      send(to, speed.value);
      scheduleOnRN(choose, to);
    },
  });

  const box = useDerivedValue(() => {
    const l = Math.max(left.value, -GIVE_WALL);
    return { left: l, width: Math.min(right.value, rights[count - 1] + GIVE_WALL) - l };
  });
  const marker = useAnimatedStyle(() => ({ width: box.value.width, transform: [{ translateX: box.value.left }] }));
  const against = useAnimatedStyle(() => ({ transform: [{ translateX: -box.value.left }] }));

  const { at: near, hover } = useHoverAt();
  const contents = (color: string, open: boolean) =>
    tabs.map((tab, i) => <Content key={tab.key} tab={tab} color={color} open={open} index={i} layouts={layouts} share={share} near={near} />);

  return (
    <GestureDetector gesture={pan}>
      <View accessibilityRole="tablist" style={styles.inside}>
        <View aria-hidden style={[styles.layer, { left: GAP }]}>
          {contents(quiet, false)}
        </View>
        <Animated.View aria-hidden style={[styles.marker, marker]}>
          <View style={[styles.clip, { backgroundColor: raised }]}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: wash }]} />
            {/* Everything once more in colour, moved against the marker so that it stays on top of the grey. */}
            <Animated.View style={[styles.layer, against]}>{contents(tint, true)}</Animated.View>
          </View>
        </Animated.View>
        {tabs.map((tab, i) => (
          <View
            key={tab.key}
            accessible
            accessibilityRole="tab"
            accessibilityLabel={typeof tab.badge === 'number' && tab.badge ? `${tab.label}, ${tab.badge} new` : tab.badge ? `${tab.label}, new` : tab.label}
            aria-selected={i === chosen}
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => onChange(tab.key)}
            {...hover(i)}
            style={[styles.target, { left: layouts[chosen].x[i], width: layouts[chosen].width[i] }]}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

type ContentProps = { tab: Tab; color: string; open: boolean; index: number; layouts: Layout[]; share: SharedValue<number[]>; near: SharedValue<number> };

/** An icon and its label, in the middle of their tab however far it is open. */
function Content({ tab, color, open: showing, index, layouts, share, near }: ContentProps) {
  const xs = layouts.map((l) => l.x[index]);
  const widths = layouts.map((l) => l.width[index]);
  const room = labelRoom(widths[index]);
  const place = useAnimatedStyle(() => {
    const open = clamp(share.value[index], 0, 1);
    const middle = blend(share.value, xs) + blend(share.value, widths) / 2;
    return { transform: [{ translateX: middle - (ICON + open * (APART + room)) / 2 }] };
  });
  // It rises a little to the mouse.
  const over = useDerivedValue(() => withSpring(near.value === index ? 1 : 0, springs.snap));
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: -1.5 * over.value }, { scale: 1 + 0.1 * over.value }] }));
  const word = useAnimatedStyle(() => ({ opacity: progress(share.value[index], 0.5, 1) }));
  return (
    <Animated.View style={[styles.content, place]}>
      <Animated.View style={rise}>
        {tab.icon(color, showing)}
        {tab.badge && !showing ? <Badge count={tab.badge} /> : null}
      </Animated.View>
      <Animated.View style={[styles.label, { width: room + 2 }, word]}>
        <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.smallLabel, { color }]}>
          {tab.label}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** What is new behind a tab. The ring in the bar's own colour cuts it out of the icon. */
function Badge({ count }: { count: number | boolean }) {
  const theme = useTheme();
  const plain = count === true;
  return (
    <View style={[styles.badge, plain ? styles.dot : null, { backgroundColor: theme.bad, borderColor: theme.raised }]}>
      {plain ? null : <Text maxFontSizeMultiplier={1} style={styles.count}>{(count as number) > 9 ? '9+' : count}</Text>}
    </View>
  );
}

/** Between the marker and the edge of the bar. */
const GAP = 7;
/** How far the marker can be pulled past the first or last tab, and how much of that its front end takes part in. */
const GIVE = 11;
const GIVE_WALL = 3;
/** How long a finger rests before the marker comes to it, in milliseconds. */
const HOLD = 180;
/** The marker's back end. Slower off the mark than `snap`, so the front pulls it along. */
const LATER = spring(0.42, 0.9);

/** Close to the page and wide, with a hairline, so that it reads as lying on top and not as printed. */
const DAY = '0px 0px 0px 0.5px rgba(16,18,24,0.08), 0px 2px 4px rgba(16,18,24,0.05), 0px 16px 36px -10px rgba(16,18,24,0.26)';
const UNDER = '0px 2px 4px rgba(16,18,24,0.1), 0px 14px 28px -10px rgba(16,18,24,0.4)';
/** On a dark page a line of light does what a shadow does by day. */
const NIGHT = 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.14), 0px 12px 32px rgba(0,0,0,0.5)';

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  shared: { paddingHorizontal: 12, gap: 8 },
  action: { width: HEIGHT, height: HEIGHT, borderRadius: HEIGHT / 2, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -7, left: 13, minWidth: 20, height: 20, borderRadius: 10, borderWidth: 2, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  dot: { top: -2, left: 15, minWidth: 12, width: 12, height: 12, paddingHorizontal: 0 },
  count: { fontSize: 11, lineHeight: 14, fontWeight: '600', color: '#ffffff', fontVariant: ['tabular-nums'] },
  bar: { ...ltr, flex: 1, maxWidth: 440, height: HEIGHT, borderRadius: HEIGHT / 2, userSelect: 'none' },
  measure: { position: 'absolute', flexDirection: 'row', opacity: 0, pointerEvents: 'none' },
  inside: { flex: 1, paddingHorizontal: GAP },
  layer: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  marker: { position: 'absolute', left: GAP, top: GAP, bottom: GAP, borderRadius: HEIGHT / 2 - GAP },
  clip: { flex: 1, borderRadius: HEIGHT / 2 - GAP, overflow: 'hidden' },
  target: { position: 'absolute', top: 0, bottom: 0, marginLeft: GAP, cursor: 'pointer' },
  content: { position: 'absolute', left: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  label: { position: 'absolute', left: ICON + APART },
});
