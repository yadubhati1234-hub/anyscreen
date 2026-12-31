import { useMemo, useRef, useState } from 'react';
import { type HostInstance, type ImageSourcePropType, type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { cancelAnimation, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { type Box, Overlay, play, spring, springs, useBack, useMeasure } from '../../foundation';
import { Crowd, Name, Tray } from './Crowd';
import { fanOf, restOf, under } from './faces';

export type Person = {
  name: string;
  source?: ImageSourcePropType;
  /** Only needed if two people have the same name. */
  id?: string;
};

export type AvatarGroupProps = {
  people: readonly Person[];
  /** How many discs at most, with the "+4" counted as one. */
  max?: number;
  size?: number;
  /** Somebody was picked out of the fan. */
  onPress?: (person: Person, index: number) => void;
  /** Off, it is only a picture, for example inside a row that is pressed as a whole. */
  spread?: boolean;
  /** What a screen reader says, for other languages: `names` are the first two, `more` is how many are left. */
  say?: (names: string[], more: number) => string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const english = (names: string[], more: number) =>
  more ? `${names.join(', ')} and ${more} more` : names.join(' and ');

/** A few people as one object. Held, it fans out under the finger; slide to somebody and let go to pick them. */
export function AvatarGroup({ people, max = 5, size = 48, onPress, spread = true, say = english, haptics = true, style }: AvatarGroupProps) {
  const window = useWindowDimensions();
  const measure = useMeasure();
  const home = useRef<HostInstance>(null);
  const [box, setBox] = useState<Box | null>(null);
  /** Opened with a tap, it stays open until somebody or nobody is picked. */
  const [stays, setStays] = useState(false);
  const [lifted, setLifted] = useState(-1);
  /** The last one lifted. The name goes on saying it while it leaves. */
  const [named, setNamed] = useState(0);

  const open = useSharedValue(0);
  const spot = useSharedValue(0);
  const up = useSharedValue(0);
  const picked = useSharedValue(-1);

  const rest = useMemo(() => restOf(people.length, max), [people.length, max]);
  const left = box?.x ?? 0;
  const fan = useMemo(() => fanOf(people.length, size, left, window.width), [people.length, size, left, window.width]);

  const lay = () => {
    if (box) return;
    measure(home, setBox);
  };
  const putAway = () => {
    setBox(null);
    setStays(false);
  };
  const tell = (i: number) => {
    setLifted(i);
    if (i >= 0) setNamed(i);
    if (haptics) play('tick');
  };
  const pick = (i: number) => {
    if (people[i]) onPress?.(people[i], i);
  };

  const point = (x: number, y: number) => {
    'worklet';
    const near = y > -size * 1.7 && y < size * 1.9;
    const i = near ? under(x, fan.start, fan.step, size, fan.faces) : -1;
    if (i === picked.value) return;
    if (i >= 0) {
      // Out of nowhere it rises where it is. From somebody else it goes over like a wave.
      if (picked.value < 0 && up.value < 0.1) spot.value = i;
      else spot.value = withSpring(i, FOLLOW);
    }
    up.value = withSpring(i < 0 ? 0 : 1, springs.settle);
    picked.value = i;
    scheduleOnRN(tell, i);
  };
  const close = () => {
    'worklet';
    if (picked.value >= 0) scheduleOnRN(pick, picked.value);
    picked.value = -1;
    up.value = withSpring(0, springs.snap);
    open.value = withSpring(0, springs.settle, (done) => {
      if (done) scheduleOnRN(putAway);
    });
    scheduleOnRN(setLifted, -1);
  };
  const start = () => {
    'worklet';
    cancelAnimation(open);
    open.value = withSpring(1, springs.settle);
  };

  const enabled = spread && people.length > 1;
  const pan = usePanGesture({
    enabled,
    // A list goes on scrolling under a finger that moves off at once.
    activateAfterLongPress: 130,
    shouldCancelWhenOutside: false,
    onBegin: () => {
      scheduleOnRN(lay);
    },
    onActivate: (e) => {
      start();
      point(e.x, e.y);
    },
    onUpdate: (e) => point(e.x, e.y),
    onDeactivate: (e) => {
      if (e.canceled) picked.value = -1;
      close();
    },
  });
  const tap = useTapGesture({
    enabled,
    maxDuration: 260,
    onDeactivate: (e) => {
      if (e.canceled) return;
      start();
      scheduleOnRN(setStays, true);
    },
  });
  const gesture = useExclusiveGestures(pan, tap);

  /** The whole screen, once a tap has opened it. */
  const later = usePanGesture({
    minDistance: 0,
    onBegin: (e) => point(e.x - left, e.y - (box?.y ?? 0)),
    onUpdate: (e) => point(e.x - left, e.y - (box?.y ?? 0)),
    onFinalize: () => close(),
  });
  useBack(stays, () => close());

  const crowd = { people, size, rest, fan, open, spot, up };
  const names = people.slice(0, 2).map((p) => p.name.split(' ')[0]);
  return (
    <>
      {/* Takes its place as the parent wants it. If that is the whole width, the discs still only have their own. */}
      <View style={[styles.place, style]}>
        <GestureDetector gesture={gesture}>
          <View
            ref={home}
            collapsable={false}
            accessible
            accessibilityLabel={say(names, people.length - names.length)}
            accessibilityActions={onPress && spread ? people.map((p, i) => ({ name: String(i), label: p.name })) : undefined}
            onAccessibilityAction={(e) => pick(Number(e.nativeEvent.actionName))}
            hitSlop={Math.max(0, (44 - size) / 2)}
            style={styles.discs}
          >
            <Crowd {...crowd} />
          </View>
        </GestureDetector>
      </View>
      {box ? (
        <Overlay>
          <GestureDetector gesture={later}>
            <View pointerEvents={stays ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
              <View pointerEvents="none" style={{ position: 'absolute', left: box.x, top: box.y }}>
                <Tray {...crowd} />
                <Crowd {...crowd} copy />
                <Name {...crowd} text={people[lifted < 0 ? named : lifted]?.name ?? ''} left={box.x} room={window.width} />
              </View>
            </View>
          </GestureDetector>
        </Overlay>
      ) : null}
    </>
  );
}

/** Between `track` and `snap`: it keeps up with a quick finger, and the lift can still be seen going over. */
const FOLLOW = spring(0.2, 0.95);

const styles = StyleSheet.create({
  place: { pointerEvents: 'box-none' },
  discs: { alignSelf: 'flex-start' },
});
