import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { clamp, mix, shadows, Slab, springs, type, useTheme } from '../../foundation';
import type { Person } from './AvatarGroup';
import { Disc } from './Disc';
import { type fanOf, OVERLAP, type restOf } from './faces';

export type CrowdProps = {
  people: readonly Person[];
  size: number;
  rest: ReturnType<typeof restOf>;
  fan: ReturnType<typeof fanOf>;
  /** 0 as a group, 1 fanned out. */
  open: SharedValue<number>;
  /** Who is lifted, as a place in the row that slides from one to the next, and how far. */
  spot: SharedValue<number>;
  up: SharedValue<number>;
};

/** The gap between two discs. */
const gapOf = (size: number) => {
  'worklet';
  return Math.max(1.5, size * 0.045);
};

/** How far someone is lifted out of the row, as a share of the size, and how much larger they get. */
const LIFT = 0.62;
const GROW = 1.22;

/** Where disc `i` is. Used for the disc itself and for the hole it makes in the one before it. */
function placeOf(i: number, { size, rest, fan, open, spot, up }: Omit<CrowdProps, 'people'>, lone: boolean) {
  'worklet';
  const together = Math.min(i, rest.faces) * size * (1 - OVERLAP);
  const apart = fan.start + Math.min(i, fan.discs - 1) * fan.step;
  const lifted = lone ? 0 : up.value * clamp(1 - Math.abs(i - spot.value), 0, 1);
  return { x: mix(together, apart, open.value), y: -lifted * size * LIFT, scale: 1 + (GROW - 1) * lifted };
}

/** The discs of a group. Every one is cut by the one after it, by exactly as much as that one covers right now. */
export function Crowd({ copy = false, ...props }: CrowdProps & { copy?: boolean }) {
  const { people, rest, fan, size } = props;
  return (
    <View style={{ width: rest.width(rest.more ? rest.faces + 1 : rest.faces, size), height: size }}>
      {people.map((p, i) => (
        <Face key={p.id ?? p.name} {...props} i={i} last={i === people.length - 1} copy={copy} />
      ))}
      {rest.more ? <More {...props} count={copy && fan.faces < people.length ? people.length - fan.faces : rest.more} /> : null}
    </View>
  );
}

function Face({ i, last, copy, people, ...at }: CrowdProps & { i: number; last: boolean; copy: boolean }) {
  const { size, rest, fan, open } = at;
  const { size: _, spot, up } = at;
  const next = last && !rest.more ? -1 : last ? people.length : i + 1;
  const bite = useDerivedValue(() => {
    if (next < 0) return { x: 0, y: 0, r: 0 };
    const me = placeOf(i, { size, rest, fan, open, spot, up }, false);
    const it = placeOf(next, { size, rest, fan, open, spot, up }, last);
    // The "+4" is in front of the last one, and gets smaller until it is gone if everyone has room.
    const its = last && fan.faces === people.length ? clamp(1 - open.value, 0, 1) : it.scale;
    const r = its === 0 ? 0 : its * (size / 2) + gapOf(size) * Math.min(1, its * 3);
    return { x: (it.x - me.x) / me.scale, y: (it.y - me.y) / me.scale, r: r / me.scale };
  });
  const style = useAnimatedStyle(() => {
    const { x, y, scale } = placeOf(i, { size, rest, fan, open, spot, up }, false);
    // Whoever is all behind the "+4" isn't drawn, or their edge would show round it.
    const hidden = i >= rest.faces && open.value < 0.002;
    return { opacity: hidden ? 0 : 1, transform: [{ translateX: x }, { translateY: y }, { scale }] };
  });
  return (
    <Animated.View style={[styles.face, style]}>
      <Disc name={people[i].name} source={people[i].source} size={size} bite={bite} copy={copy} />
    </Animated.View>
  );
}

function More({ count, people, ...at }: CrowdProps & { count: number }) {
  const theme = useTheme();
  const { size, rest, fan, open, spot, up } = at;
  const everyone = fan.faces === people.length;
  const style = useAnimatedStyle(() => {
    const { x } = placeOf(people.length, { size, rest, fan, open, spot, up }, true);
    return { transform: [{ translateX: x }, { scale: everyone ? clamp(1 - open.value, 0, 1) : 1 }] };
  });
  return (
    <Animated.View style={[styles.face, styles.more, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.well }, style]}>
      <Text allowFontScaling={false} style={[styles.count, { fontSize: size * 0.34, color: theme.ink }]}>
        +{count}
      </Text>
    </Animated.View>
  );
}

/** The tray they stand on while they are fanned out, over whatever is on the page there. */
export function Tray({ size, rest, fan, open }: Pick<CrowdProps, 'size' | 'rest' | 'fan' | 'open'>) {
  const theme = useTheme();
  const from = rest.width(rest.more ? rest.faces + 1 : rest.faces, size);
  const style = useAnimatedStyle(() => {
    const t = open.value;
    const left = mix(0, fan.start, t) - PAD * t;
    return { opacity: clamp(t * 6, 0, 1), transform: [{ translateX: left }], width: mix(from, fan.total, t) + 2 * PAD * t };
  });
  return (
    <Animated.View
      style={[styles.tray, { height: size + 2 * PAD, borderRadius: size / 2 + PAD, backgroundColor: theme.raised, boxShadow: theme.dark ? EDGE : shadows.raised }, style]}
    />
  );
}

type NameProps = Pick<CrowdProps, 'size' | 'fan' | 'open' | 'spot' | 'up'> & { text: string; left: number; room: number };

/** The name over whoever is lifted. It slides along with the lift and stays on the screen. */
export function Name({ text, left, room, size, fan, open, spot, up }: NameProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const wide = useSharedValue(0);
  const style = useAnimatedStyle(() => {
    const middle = fan.start + spot.value * fan.step + size / 2;
    const half = wide.value / 2 + 12;
    const x = clamp(middle, half - left, Math.max(half - left, room - half - left));
    return {
      opacity: width ? clamp(up.value * 2 - 0.6, 0, 1) * clamp(open.value * 2 - 0.6, 0, 1) : 0,
      transform: [{ translateX: x - WIDE / 2 }, { translateY: (1 - up.value) * 10 }],
    };
  });
  const plate = useAnimatedStyle(() => ({ width: wide.value }));
  return (
    <Animated.View style={[styles.name, { top: -size * (LIFT + (GROW - 1) / 2) - 44 }, style]}>
      <Animated.View style={[styles.plate, plate]}>
        <Slab radius={17} />
      </Animated.View>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        onLayout={(e) => {
          const to = e.nativeEvent.layout.width;
          wide.value = width ? withSpring(to, springs.snap) : to;
          setWidth(to);
        }}
        style={[type.smallLabel, styles.said, { color: theme.onSlab }]}
      >
        {text}
      </Text>
    </Animated.View>
  );
}

const PAD = 7;
const WIDE = 320;
const EDGE = 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.22), 0px 12px 48px -4px rgba(0,0,0,0.8)';

const styles = StyleSheet.create({
  face: { position: 'absolute', left: 0, top: 0 },
  more: { alignItems: 'center', justifyContent: 'center' },
  count: { fontWeight: '600', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  tray: { position: 'absolute', left: 0, top: -PAD },
  name: { position: 'absolute', left: 0, width: WIDE, height: 34, alignItems: 'center', justifyContent: 'center' },
  plate: { position: 'absolute', height: 34, borderRadius: 17, overflow: 'hidden' },
  said: { paddingHorizontal: 14, includeFontPadding: false },
});
