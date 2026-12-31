import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef } from 'react';
import { type ColorValue, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useInsets } from './Root';

type Size = { width: number; height: number };

/** From this width on a list or a button stops growing with the window, and the screen stands in the middle. */
const WIDE = 700;
const COLUMN = 600;

const RoomContext = createContext<Size | null>(null);

const fit = (free: number, whole: boolean) => (whole || free <= WIDE ? free : COLUMN);

/**
 * The width a screen has for itself, in place of the window's: without what lies at the sides, such as the
 * strip with the clock and the tab bar on an iPhone Duo or the camera of a phone held sideways, and no wider
 * than reads well. The height is the window's.
 */
export function useRoom(whole = false) {
  const window = useWindowDimensions();
  const insets = useInsets();
  const room = useContext(RoomContext);
  return {
    width: room?.width ?? fit(window.width - insets.left - insets.right, whole),
    height: window.height,
    fontScale: window.fontScale,
  };
}

type RoomProps = {
  /** Colours the window from edge to edge, also under what lies at the sides. */
  ground?: ColorValue;
  /** Takes all the free width of a wide window, for a wall of photos or a chart. */
  whole?: boolean;
  children: ReactNode;
};

/** Keeps a whole screen between what lies at the sides. What is inside has no side insets left to mind. */
export function Room({ ground, whole = false, children }: RoomProps) {
  const insets = useInsets();
  const { width, height } = useRoom(whole);
  const size = useMemo(() => ({ width, height }), [width, height]);
  const inner = useMemo(() => ({ ...insets, left: 0, right: 0 }), [insets]);
  return (
    <View style={[styles.fill, { backgroundColor: ground, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <SafeAreaInsetsContext.Provider value={inner}>
        <RoomContext.Provider value={size}>
          <View style={[styles.fill, styles.middle, { width }]}>{children}</View>
        </RoomContext.Provider>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

/**
 * Runs once whenever the window gets another width while `active`: a phone that is folded or turned. What was placed by a
 * measurement, such as an open menu, is in the wrong place then. The height doesn't count, because a keyboard changes it too.
 */
export function useRefold(active: boolean, run: () => void) {
  const { width } = useWindowDimensions();
  const before = useRef(width);
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (before.current === width) return;
    before.current = width;
    if (active) latest.current();
  }, [width, active]);
}

const styles = StyleSheet.create({ fill: { flex: 1 }, middle: { alignSelf: 'center' } });
