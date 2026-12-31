import { Children, createContext, isValidElement, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring } from '../../foundation';
import { staying } from './spots';

/** Whether a row is the first of its group, and so has no hairline above it. */
export const First = createContext(true);

/** Draws its children, and lets those that come and go open and close their own space. */
export function Folding({ children }: { children: ReactNode }) {
  const now = new Map<string, ReactElement>();
  for (const child of Children.toArray(children)) if (isValidElement(child)) now.set(String(child.key), child);
  const keys = [...now.keys()];

  const [shown, setShown] = useState(keys);
  const list = staying(shown, keys);
  if (list.join() !== shown.join()) setShown(list);

  // A row that the app no longer has goes on looking as it did last.
  const last = useRef(now);
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
    for (const [key, row] of now) last.current.set(key, row);
  });

  return list.map((key) => (
    <First key={key} value={key === (keys[0] ?? list[0])}>
      <Fold
        gone={!now.has(key)}
        late={settled.current}
        onGone={() => {
          last.current.delete(key);
          setShown((all) => all.filter((one) => one !== key));
        }}
      >
        {now.get(key) ?? last.current.get(key)}
      </Fold>
    </First>
  ));
}

type FoldProps = {
  gone: boolean;
  /** It came after the list was already there, so it has to open. */
  late: boolean;
  onGone: () => void;
  children: ReactNode;
};

function Fold({ gone, late, onGone, children }: FoldProps) {
  const open = useSharedValue(late ? 0 : 1);
  const tall = useSharedValue(0);
  const forget = useRef(onGone);
  useEffect(() => {
    forget.current = onGone;
  });

  useEffect(() => {
    const done = () => forget.current();
    open.value = withSpring(gone ? 0 : 1, { ...SPACE, energyThreshold: 1e-5 }, (finished) => {
      if (finished && gone) scheduleOnRN(done);
    });
  }, [gone, open]);

  const space = useAnimatedStyle(() => ({
    height: open.value >= 0.999 || (tall.value === 0 && open.value > 0.5) ? 'auto' : Math.max(0, open.value * tall.value),
    marginBottom: -ROOM * open.value,
    opacity: Math.min(1, open.value * 1.4),
  }));
  return (
    <Animated.View
      pointerEvents={gone ? 'none' : 'box-none'}
      aria-hidden={gone}
      accessibilityElementsHidden={gone}
      importantForAccessibility={gone ? 'no-hide-descendants' : 'auto'}
      style={[styles.fold, space]}
    >
      <View
        style={styles.room}
        onLayout={(e) => {
          tall.value = e.nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

/** No bounce: the rows below are being moved by this, and there may be many. */
const SPACE = spring(0.38, 1);

/** What a control in a row may throw as a shadow, below and to the sides. A fold clips, so it is that much larger. */
const ROOM = 36;

const styles = StyleSheet.create({
  fold: { overflow: 'hidden', marginHorizontal: -ROOM },
  room: { paddingHorizontal: ROOM, paddingBottom: ROOM, pointerEvents: 'box-none' },
});
