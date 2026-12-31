import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, fling, Icon, type IconName, play, Press, project, spring, springs, tabular, type, useBack, useInsets, useRoom, useTheme } from '../../foundation';

export type MenuItem = {
  key: string;
  label: string;
  icon?: IconName;
  /** Stands at the end of the row, for example how many are unread. */
  note?: string;
};

export type SideMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly MenuItem[];
  /** Where the reader is. */
  value: string;
  onSelect: (key: string) => void;
  /** Above the items, for example whose app this is. It is given the colour of writing on the menu. */
  header?: (color: string) => ReactNode;
  /** At the bottom, for example the way out. */
  footer?: (color: string) => ReactNode;
  /** Width of the menu. The page stays in view beside it. */
  width?: number;
  closeLabel?: string;
  haptics?: boolean;
  /** The page. A pull from its left edge opens the menu. */
  children: ReactNode;
};

const DOOR = spring(0.42, 0.9);
const EDGE = 28;
const ROW = 52;

/** The places of an app, behind its left edge. The menu comes in over the page, and its rows arrive one after the other with the finger. */
export function SideMenu({ open, onOpenChange, items, value, onSelect, header, footer, width: asked, closeLabel = 'Close the menu', haptics = true, children }: SideMenuProps) {
  const theme = useTheme();
  const insets = useInsets();
  const still = useReducedMotion();
  const screen = useRoom(true).width;
  /** Of a row, and of the panel, which also lies under what stands at the left edge. */
  const row = Math.min(asked ?? 320, screen - 56);
  const width = row + insets.left;
  const [solid, onSolid] = [theme.raised, theme.ink];

  /** 0 is shut and 1 is open. */
  const door = useSharedValue(open ? 1 : 0);
  const start = useSharedValue(0);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  useEffect(() => {
    door.value = still ? (open ? 1 : 0) : withSpring(open ? 1 : 0, DOOR, (over) => {
      if (over && !open) scheduleOnRN(setThere, false);
    });
  }, [open, still, door]);
  useBack(open, () => onOpenChange(false));

  const land = (to: boolean, velocity: number) => {
    if (to === open) door.value = fling(to ? 1 : 0, { ...DOOR, velocity }, (over) => {
      if (over && !to) scheduleOnRN(setThere, false);
    });
    else {
      if (haptics) play('tick');
      onOpenChange(to);
    }
  };
  const edge = useDrag(!open, { door, start, width, onStart: () => setThere(true), onLand: land });
  const shut = useDrag(open, { door, start, width, onStart: () => setThere(true), onLand: land });

  const scrim = useAnimatedStyle(() => ({ opacity: clamp(door.value, 0, 1) * (theme.dark ? 0.6 : 0.4) }));
  const page = useAnimatedStyle(() => ({ transform: [{ translateX: door.value * width * 0.22 }] }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateX: (door.value - 1) * width }] }));
  const at = items.findIndex((i) => i.key === value);
  return (
    <View style={styles.all}>
      <Animated.View aria-hidden={open} accessibilityElementsHidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'} style={[styles.page, page]}>
        {children}
      </Animated.View>
      <GestureDetector gesture={edge}>
        <View pointerEvents={open ? 'none' : 'auto'} style={styles.edge} />
      </GestureDetector>
      <GestureDetector gesture={shut}>
        <View pointerEvents={open ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.dark ? '#000' : theme.ink }, scrim]}>
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={() => onOpenChange(false)} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal={open}
            style={[styles.panel, { width: width + 60, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20, backgroundColor: solid }, panel]}
          >
            {there ? (
              <>
                {header ? <Row door={door} i={0} width={row}><View style={styles.header}>{header(onSolid)}</View></Row> : null}
                <View accessibilityRole="menu" style={styles.items}>
                  <Mark at={at} left={insets.left} color={theme.wash} />
                  {items.map((item, i) => (
                    <Row key={item.key} door={door} i={i + 1} width={row}>
                      <Press
                        accessibilityRole="menuitem"
                        aria-current={item.key === value ? 'page' : undefined}
                        accessibilityState={{ selected: item.key === value }}
                        accessibilityLabel={item.note ? `${item.label}, ${item.note}` : item.label}
                        onPress={() => {
                          if (haptics && item.key !== value) play('tick');
                          onSelect(item.key);
                          onOpenChange(false);
                        }}
                        row={styles.lit}
                        style={styles.item}
                      >
                        {item.icon ? <Icon name={item.icon} size={22} color={item.key === value ? theme.tint : theme.quiet} /> : null}
                        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.label, styles.label, { color: item.key === value ? theme.tint : onSolid }]}>{item.label}</Text>
                        {item.note ? <Text maxFontSizeMultiplier={1.3} style={[type.small, tabular, { color: theme.quiet }]}>{item.note}</Text> : null}
                      </Press>
                    </Row>
                  ))}
                </View>
                {footer ? <Row door={door} i={items.length + 1} width={row}><View style={styles.header}>{footer(onSolid)}</View></Row> : null}
              </>
            ) : null}
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

type Drag = { door: SharedValue<number>; start: SharedValue<number>; width: number; onStart: () => void; onLand: (open: boolean, velocity: number) => void };

/** The menu under the finger. One of these lies along the edge of the page, the other over everything while the menu is open. */
function useDrag(enabled: boolean, { door, start, width, onStart, onLand }: Drag) {
  return usePanGesture({
    enabled,
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    // @ts-expect-error Only the web has it: the page still scrolls from here.
    touchAction: 'pan-y',
    onActivate: () => {
      cancelAnimation(door);
      start.value = door.value;
      scheduleOnRN(onStart);
    },
    onUpdate: (e) => {
      const to = start.value + e.translationX / width;
      door.value = to > 1 ? 1 + (to - 1) * 0.12 : Math.max(0, to);
    },
    onDeactivate: (e) => {
      const to = start.value + (e.translationX + project(e.velocityX)) / width > 0.5;
      scheduleOnRN(onLand, to, e.velocityX / width);
    },
  });
}

/** Rows further down lag a little more behind the edge of the menu. */
function Row({ door, i, width, children }: { door: SharedValue<number>; i: number; width: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const left = 1 - Math.min(1, door.value);
    return { opacity: 1 - left * 0.8, transform: [{ translateX: -left * (18 + i * 16) }] };
  });
  // Beyond the width there is only colour, for when it is pulled too far.
  return <Animated.View style={[{ width, alignSelf: 'flex-end' }, style]}>{children}</Animated.View>;
}

function Mark({ at, left, color }: { at: number; left: number; color: string }) {
  const y = useSharedValue(at);
  useEffect(() => {
    y.value = withSpring(at, springs.snap);
  }, [at, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * ROW }] }));
  if (at < 0) return null;
  return <Animated.View pointerEvents="none" style={[styles.mark, { left: 72 + left, backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  all: { flex: 1, overflow: 'hidden' },
  page: { flex: 1 },
  edge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: EDGE },
  panel: { position: 'absolute', left: -60, top: 0, bottom: 0 },
  header: { paddingHorizontal: 24 },
  items: { flex: 1, marginTop: 28 },
  lit: { borderRadius: 14 },
  item: { height: ROW, marginLeft: 12, marginRight: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 16 },
  label: { flex: 1 },
  mark: { position: 'absolute', right: 12, top: 0, height: ROW, borderRadius: 16 },
});
