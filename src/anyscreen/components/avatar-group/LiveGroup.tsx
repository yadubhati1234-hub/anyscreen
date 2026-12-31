import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Roll, spring, springs, useTheme } from '../../foundation';
import { Avatar, type Person } from '../avatar';
import { lineUp } from './line';

export type LiveGroupProps = {
  /** Who is there, in the order they came. Add somebody or take somebody out, and the row makes room or closes up. */
  people: readonly Person[];
  /** How many discs at most, with the "+4" counted as one. */
  max?: number;
  size?: number;
  /** Names or ids of those who are doing something at the moment. They stand a little higher. */
  active?: readonly string[];
  /** What it stands on, for the gap between two discs. The theme's page unless you say. */
  ground?: string;
  /** What a screen reader says. */
  say?: (people: readonly Person[]) => string;
  style?: StyleProp<ViewStyle>;
};

const keyOf = (p: Person) => p.id ?? p.name;
const english = (people: readonly Person[]) => (people.length ? people.map((p) => p.name).join(', ') : 'Nobody');

/** The people who are here right now, as one row. Whoever comes slides in at the end, and whoever goes leaves no hole. */
export function LiveGroup({ people, max = 5, size = 48, active, ground, say = english, style }: LiveGroupProps) {
  const theme = useTheme();
  const { shown, more, width } = lineUp(people.length, max, size);
  const now = people.slice(0, shown);

  /** Those who are leaving are drawn until they are gone. */
  const [leaving, setLeaving] = useState<{ person: Person; i: number }[]>([]);
  const [last, setLast] = useState(now);
  if (last.length !== now.length || last.some((p, i) => keyOf(p) !== keyOf(now[i]))) {
    const gone = last.flatMap((person, i) => (now.some((p) => keyOf(p) === keyOf(person)) ? [] : [{ person, i }]));
    setLast(now);
    setLeaving([...leaving.filter((l) => !now.some((p) => keyOf(p) === keyOf(l.person))), ...gone]);
  }

  const room = useSharedValue(width);
  useEffect(() => {
    room.value = withSpring(width, springs.settle);
  }, [width, room]);
  const box = useAnimatedStyle(() => ({ width: room.value }));
  const back = ground ?? theme.ground;
  return (
    <Animated.View
      accessible
      accessibilityLabel={say(people)}
      accessibilityLiveRegion="polite"
      style={[{ height: size }, box, style]}
    >
      {[...now.map((person, i) => ({ person, i, here: true })), ...leaving.map((l) => ({ ...l, here: false }))].map(({ person, i, here }) => (
        <Place
          key={keyOf(person)}
          person={person}
          at={lineUp.at(i, size)}
          layer={i}
          here={here}
          up={!!active?.includes(keyOf(person))}
          size={size}
          ground={back}
          onGone={() => setLeaving((all) => all.filter((l) => keyOf(l.person) !== keyOf(person)))}
        />
      ))}
      <More more={more} at={lineUp.at(shown, size)} size={size} ground={back} />
    </Animated.View>
  );
}

type PlaceProps = { person: Person; at: number; layer: number; here: boolean; up: boolean; size: number; ground: string; onGone: () => void };

function Place({ person, at, layer, here, up, size, ground, onGone }: PlaceProps) {
  const x = useSharedValue(at);
  const seen = useSharedValue(0);
  const rise = useSharedValue(0);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) first.current = false;
    else x.set(withSpring(at, springs.settle));
  }, [at, x]);
  useEffect(() => {
    seen.value = withSpring(here ? 1 : 0, here ? ARRIVE : { ...springs.snap, energyThreshold: 1e-4 }, (over) => {
      if (over && !here) scheduleOnRN(onGone);
    });
    // The callback is only of interest at the moment somebody leaves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, seen]);
  useEffect(() => {
    rise.value = withSpring(up && here ? 1 : 0, springs.pop);
  }, [up, here, rise]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, seen.value * 2)),
    // Somebody new comes in from the side the row grows to.
    transform: [{ translateX: x.value + (1 - Math.min(1, seen.value)) * (here ? size * 0.7 : 0) }, { translateY: -rise.value * size * 0.14 }, { scale: Math.max(0.01, 0.4 + 0.6 * seen.value) }],
  }));
  return (
    <Animated.View style={[styles.place, { zIndex: layer }, style]}>
      <Disc size={size} ground={ground}>
        <Avatar name={person.name} source={person.source} size={size} />
      </Disc>
    </Animated.View>
  );
}

function More({ more, at, size, ground }: { more: number; at: number; size: number; ground: string }) {
  const theme = useTheme();
  const x = useSharedValue(at);
  const seen = useSharedValue(more ? 1 : 0);
  const [count, setCount] = useState(more);
  if (more && more !== count) setCount(more);
  useEffect(() => {
    x.value = withSpring(at, springs.settle);
    seen.value = withSpring(more ? 1 : 0, springs.snap);
  }, [at, more, x, seen]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, seen.value * 2)), transform: [{ translateX: x.value }, { scale: Math.max(0.01, 0.4 + 0.6 * seen.value) }] }));
  return (
    <Animated.View style={[styles.place, styles.last, style]}>
      <Disc size={size} ground={ground}>
        <View style={[styles.more, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.press }]}>
          <Roll text={`+${count}`} value={count} size={size * 0.34} color={theme.ink} weight="600" align="center" />
        </View>
      </Disc>
    </Animated.View>
  );
}

/** The gap between two discs is a rim in the colour of the page, so that they can slide over each other. */
function Disc({ size, ground, children }: { size: number; ground: string; children: ReactNode }) {
  const rim = Math.max(2, size * 0.055);
  return <View style={{ margin: -rim, padding: rim, borderRadius: size, backgroundColor: ground }}>{children}</View>;
}

const ARRIVE = spring(0.46, 0.74);

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, top: 0 },
  last: { zIndex: 99 },
  more: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
