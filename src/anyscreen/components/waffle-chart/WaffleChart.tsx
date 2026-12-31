import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, ltr, play, Press, spring, useHoverOn, useKinds, useTheme } from '../../foundation';
import { tilePath, tilesFor } from './tiles';

export type WafflePart = { id: string; label: string; value: number };

export type WaffleChartProps = {
  /** What the tiles are: "100 grams of muesli". */
  label: string;
  /** From the lower left on. Up to six; beyond that the tones are hard to tell apart. */
  parts: readonly WafflePart[];
  /** The part whose tiles have joined. */
  value: string;
  onChange: (id: string) => void;
  /** Read out with the name: "52 grams". */
  format?: (value: number) => string;
  /** Width of the square. */
  size: number;
  /** Tiles on each side. With 10 there are 100, one for each percent. */
  columns?: number;
  /** The names below, to tap on. */
  names?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const GAP = 5;
const JOIN = spring(0.38, 0.78);

/** A whole as a hundred tiles. Slide over them: the tiles of a part join into one piece, and come apart again behind the finger. */
export function WaffleChart({ label, parts, value, onChange, format = String, size, columns = 10, names = true, haptics = true, style }: WaffleChartProps) {
  const theme = useTheme();
  const steps = useKinds(parts.length);
  const pitch = (size + GAP) / columns;
  const key = parts.map((p) => p.value).join();
  const ends = useMemo(() => {
    let sum = 0;
    return tilesFor(key.split(',').map(Number), columns * columns).map((n) => (sum += n));
  }, [key, columns]);
  const chosen = parts.findIndex((p) => p.id === value);

  const latest = useRef({ parts, onChange, haptics });
  useEffect(() => {
    latest.current = { parts, onChange, haptics };
  });
  const tell = useCallback((i: number) => {
    if (latest.current.haptics) play('tick');
    latest.current.onChange(latest.current.parts[i].id);
  }, []);
  const said = useSharedValue(chosen);
  useEffect(() => {
    said.value = chosen;
  }, [chosen, said]);
  const read = (x: number, y: number) => {
    'worklet';
    const column = clamp(Math.floor(x / pitch), 0, columns - 1);
    const row = clamp(Math.floor((size - y) / pitch), 0, columns - 1);
    const i = ends.findIndex((end) => row * columns + column < end);
    if (i < 0 || i === said.value) return;
    said.value = i;
    scheduleOnRN(tell, i);
  };
  const pan = usePanGesture({ minDistance: 0, onBegin: (e) => read(e.x, e.y), onUpdate: (e) => read(e.x, e.y) });

  const { hover } = useHoverOn((x, y) => {
    read(x, y);
    return said.value;
  });

  return (
    <View accessibilityLabel={label} style={[{ width: size }, ltr, styles.root, style]}>
      <GestureDetector gesture={pan}>
        <View aria-hidden importantForAccessibility="no-hide-descendants" {...hover} style={{ width: size, height: size, cursor: 'pointer' }}>
          <Svg pointerEvents="none" width={size + GAP} height={size + GAP} style={styles.tiles}>
            {parts.map((p, i) => (
              <Tiles key={p.id} from={ends[i - 1] ?? 0} to={ends[i]} on={i === chosen} fill={steps[i].fill} {...{ columns, pitch }} />
            ))}
          </Svg>
        </View>
      </GestureDetector>
      {names ? (
        <View style={styles.names}>
          {parts.map((p, i) => (
            <Press key={p.id} accessibilityRole="button" accessibilityLabel={`${p.label}, ${format(p.value)}`} accessibilityState={{ selected: i === chosen }} aria-selected={i === chosen} onPress={() => (p.id === value ? undefined : tell(i))} hitSlop={6} style={styles.name}>
              <View style={[styles.key, { backgroundColor: steps[i].fill }]} />
              <Text maxFontSizeMultiplier={1.3} style={[styles.word, { color: i === chosen ? theme.ink : theme.quiet }]}>{p.label}</Text>
            </Press>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type TilesProps = { from: number; to: number; on: boolean; fill: string; columns: number; pitch: number };

function Tiles({ from, to, on, fill, columns, pitch }: TilesProps) {
  const round = pitch * 0.16;
  const joined = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    joined.value = withSpring(on ? 1 : 0, JOIN);
  }, [on, joined]);
  const tiles = useAnimatedProps(() => ({ d: tilePath(from, to, columns, columns, pitch, GAP, round, Math.max(0, joined.value)) }));
  return <AnimatedPath fill={fill} stroke={fill} strokeWidth={round * 2} strokeLinejoin="round" animatedProps={tiles} />;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  root: { flexShrink: 0, userSelect: 'none' },
  tiles: { position: 'absolute', left: -GAP / 2, top: -GAP / 2, overflow: 'visible' },
  names: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8, marginTop: 26 },
  name: { flexDirection: 'row', alignItems: 'center', minHeight: 28 },
  key: { width: 14, height: 14, borderRadius: 4, marginRight: 8 },
  word: { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
});
