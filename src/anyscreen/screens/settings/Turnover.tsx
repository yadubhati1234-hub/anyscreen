import { type ComponentRef, createContext, type ReactNode, type RefObject, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring, usePalette, useTheme } from '../../foundation';

type Turn = (then: () => void) => void;
type Keep = { view: RefObject<ComponentRef<typeof View> | null>; copy: ReactNode };
/** `keeps` holds everything on the page that is drawn once more on top of the disc. */
const TurnContext = createContext<{ turn: Turn; keeps: Set<Keep> }>({ turn: (then) => then(), keeps: new Set() });

/** Turns the page from light to dark or back, and calls `then` at the moment nobody can see the difference. */
export const useTurnover = () => useContext(TurnContext).turn;

/** Fills its parent with something that keeps its own colours while the page turns, such as a colour to choose. */
export function KeepsColour({ children }: { children: ReactNode }) {
  const { keeps } = useContext(TurnContext);
  const view = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    const keep = { view, copy: children };
    keeps.add(keep);
    return () => void keeps.delete(keep);
  }, [keeps, children]);
  return (
    <View ref={view} collapsable={false} style={StyleSheet.absoluteFill}>
      {children}
    </View>
  );
}

type Copy = { left: number; top: number; width: number; height: number; copy: ReactNode };

type Spot = { x: number; y: number; reach: number; then: () => void };

/**
 * Light and dark change from under the finger. A disc grows over the page and turns light into dark below it, in the
 * same hue. That is very nearly the other theme, so once the disc has covered everything, the theme changes and the
 * disc is taken away in the same frame.
 */
export function Turnover({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const theme = useTheme();
  const palette = usePalette();
  const still = useReducedMotion();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [copies, setCopies] = useState<Copy[]>([]);
  const [keeps] = useState(() => new Set<Keep>());
  const waiting = useRef<Spot | null>(null);
  const touch = useRef({ x: width / 2, y: height / 2 });
  const grown = useSharedValue(0);

  const finish = useCallback(() => {
    const { current } = waiting;
    waiting.current = null;
    setSpot(null);
    setCopies([]);
    current?.then();
  }, []);

  const turn = useMemo<Turn>(
    () => (then) => {
      // Somebody quicker than the disc gets the new one at once.
      if (waiting.current || still) {
        waiting.current = null;
        setSpot(null);
        setCopies([]);
        then();
        return;
      }
      const { x, y } = touch.current;
      const next = { x, y, then, reach: Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 2 };
      waiting.current = next;
      for (const { view, copy } of keeps) {
        view.current?.measureInWindow((left, top, w, h) => {
          if (waiting.current === next) setCopies((all) => [...all, { left, top, width: w, height: h, copy }]);
        });
      }
      grown.value = 0;
      setSpot(next);
      grown.value = withSpring(1, GROW);
    },
    [grown, keeps, still, width, height],
  );
  useAnimatedReaction(
    () => grown.value >= FULL,
    (full, before) => {
      if (full && before === false) scheduleOnRN(finish);
    },
    [finish],
  );
  const context = useMemo(() => ({ turn, keeps }), [turn, keeps]);
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0.001, grown.value / FULL) }] }));
  // One on top of the other. The page comes out exactly as it will be, and everything on it close to that.
  const coats: ViewStyle[] = [
    // Black where the page was, and lighter the further a colour was from it.
    { mixBlendMode: 'difference', backgroundColor: theme.ground },
    // White where the page was, if the light one comes.
    ...(theme.dark ? [{ mixBlendMode: 'difference', backgroundColor: '#ffffff' } as const] : []),
    // The opposite of blue is yellow. This puts the hue back, and only keeps how light it is.
    { mixBlendMode: 'color', backgroundColor: theme.faint },
    theme.dark ? { mixBlendMode: 'multiply', backgroundColor: palette.light.ground } : { mixBlendMode: 'screen', backgroundColor: palette.dark.ground },
  ];

  return (
    <TurnContext value={context}>
      <View
        style={styles.page}
        // Only looks where the finger came down, and leaves the touch to the page.
        onStartShouldSetResponderCapture={(e) => {
          touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          return false;
        }}
      >
        {children}
        {spot
          ? coats.map((coat, i) => (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={[
                  styles.disc,
                  coat,
                  { left: spot.x - spot.reach, top: spot.y - spot.reach, width: spot.reach * 2, height: spot.reach * 2, borderRadius: spot.reach },
                  disc,
                ]}
              />
            ))
          : null}
        {copies.map(({ copy, ...place }, i) => (
          <View key={i} aria-hidden pointerEvents="none" style={[styles.disc, place]}>
            {copy}
          </View>
        ))}
      </View>
    </TurnContext>
  );
}

/** It has covered the last corner here, while it is still moving. A spring takes as long again for its last few points. */
const FULL = 0.86;
/** Slow enough to see where it comes from, and over before anyone has to wait for it. */
const GROW = spring(0.8, 1);

const styles = StyleSheet.create({
  page: { flex: 1, overflow: 'hidden', isolation: 'isolate' },
  disc: { position: 'absolute' },
});
