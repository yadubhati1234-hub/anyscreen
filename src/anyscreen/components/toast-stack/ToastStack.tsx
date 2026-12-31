import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { type SharedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { Overlay, springs, useInsets } from '../../foundation';
import { listed, reachOf } from './pile';
import { ToastCard } from './ToastCard';
import { toasts } from './toasts';

export type ToastStackProps = {
  /** The edge they come from. */
  position?: 'top' | 'bottom';
  /** Room to leave at that edge inside the safe area, for example for a tab bar. */
  offset?: number;
  haptics?: boolean;
};

/** What the cards share. */
export type Pile = {
  /** 0 piled up, 1 a list. */
  open: SharedValue<number>;
  /** How far the finger goes from one to the other. */
  reach: SharedValue<number>;
  frontHeight: SharedValue<number>;
  frontWidth: SharedValue<number>;
  /** The place of a card that would leave if it were let go now. Those behind it already close the gap. */
  parting: SharedValue<number>;
  /** 1 if the edge is below, -1 if it is above. */
  edge: 1 | -1;
};

/** Put this in your app once, inside `AnyscreenRoot`. Show toasts from anywhere with `useToasts`. */
export function ToastStack({ position = 'bottom', offset = 0, haptics = true }: ToastStackProps) {
  const insets = useInsets();
  const entries = useSyncExternalStore(toasts.subscribe, toasts.read, toasts.read);
  const [sizes, setSizes] = useState<Record<number, { width: number; height: number }>>({});
  const [held, setHeld] = useState(false);
  const [opened, setOpened] = useState(false);
  const reading = useScreenReader();

  const edge = position === 'bottom' ? 1 : -1;
  const open = useSharedValue(0);
  const reach = useSharedValue(0);
  const frontHeight = useSharedValue(0);
  const frontWidth = useSharedValue(0);
  const parting = useSharedValue(-1);
  const pile = useMemo<Pile>(
    () => ({ open, reach, frontHeight, frontWidth, parting, edge }),
    [open, reach, frontHeight, frontWidth, parting, edge],
  );

  const there = entries.filter((e) => !e.gone).reverse();
  const ranks = new Map(there.map((e, i) => [e.id, i]));
  const heights = there.map((e) => sizes[e.id]?.height ?? 0);
  const places = listed(heights);
  const front = there[0] && sizes[there[0].id];

  useEffect(() => {
    if (!front) return;
    // The first one has nothing to grow from.
    frontHeight.value = frontHeight.value ? withSpring(front.height, springs.snap) : front.height;
    frontWidth.value = frontWidth.value ? withSpring(front.width, springs.snap) : front.width;
  }, [front?.width, front?.height]);
  useEffect(() => {
    reach.value = reachOf(heights);
    parting.value = -1;
    if (there.length < 2) show(false);
  }, [heights.join()]);

  const show = (to: boolean) => {
    setOpened(to);
    open.value = withSpring(to ? 1 : 0, springs.settle);
  };
  // A list nobody touches any more goes back to being a pile, and time starts again.
  useEffect(() => {
    if (!opened || held || reading) return;
    const id = setTimeout(() => show(false), 5000);
    return () => clearTimeout(id);
  }, [opened, held, reading, entries]);

  // A mouse on the pile opens it and stops the clock. From one card to the next it is gone for a moment only.
  const away = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(away.current), []);
  const point = (to: boolean) => {
    clearTimeout(away.current);
    if (to) {
      setHeld(true);
      if (there.length > 1) show(true);
    } else {
      away.current = setTimeout(() => {
        setHeld(false);
        show(false);
      }, 320);
    }
  };

  const known = useRef(new Map<number, number>());
  useEffect(() => {
    for (const e of entries) {
      if (e.gone || known.current.get(e.id) === e.edition) continue;
      known.current.set(e.id, e.edition);
      AccessibilityInfo.announceForAccessibility([e.text, e.detail, e.action?.label].filter(Boolean).join('. '));
    }
    if (!entries.length) known.current.clear();
  }, [entries]);

  if (!entries.length) return null;
  const from = Math.max(edge > 0 ? insets.bottom : insets.top, 12) + offset;
  return (
    // At the bottom an older toast would lie on the keys of a sheet, so only the ones at the top stay above it.
    <Overlay above={edge < 0}>
      <View pointerEvents="box-none" style={[styles.edge, { left: insets.left, right: insets.right }, edge > 0 ? { bottom: from } : { top: from }]}>
        {entries.map((e) => (
          <ToastCard
            key={e.id}
            entry={e}
            rank={ranks.get(e.id)}
            count={there.length}
            inList={places[ranks.get(e.id) ?? 0] ?? 0}
            size={sizes[e.id]}
            pile={pile}
            away={from}
            paused={held || opened}
            keeps={reading && !!e.action}
            opened={opened}
            haptics={haptics}
            onSize={(size) => setSizes((all) => ({ ...all, [e.id]: size }))}
            onPoint={point}
            onHold={setHeld}
            onOpen={show}
            onOut={() => {
              toasts.remove(e.id);
              setSizes(({ [e.id]: _, ...rest }) => rest);
            }}
          />
        ))}
      </View>
    </Overlay>
  );
}

function useScreenReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // A browser can't know, and React Native Web always says yes.
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setOn);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}

const styles = StyleSheet.create({ edge: { position: 'absolute', left: 0, right: 0, alignItems: 'center' } });
