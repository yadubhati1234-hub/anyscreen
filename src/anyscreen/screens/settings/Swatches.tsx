import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Lacquer, Press, shadows, springs, useTheme } from '../../foundation';
import type { Colour } from './pages/AppearancePage';
import { KeepsColour } from './Turnover';

type SwatchesProps = { colours: readonly Colour[]; value: string | null; onChange: (value: string | null) => void };

/** The same key in every colour, and one ring that goes to the chosen one. */
export function Swatches({ colours, value, onChange }: SwatchesProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const chosen = Math.max(0, colours.findIndex((c) => c.value === value));
  const apart = colours.length > 1 ? (width - SIZE) / (colours.length - 1) : 0;
  const at = useSharedValue(chosen);
  useEffect(() => {
    at.value = withSpring(chosen, springs.snap);
  }, [chosen, at]);
  const ring = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * apart }] }));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Colour" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.row}>
      {colours.map((colour) => (
        <Press
          key={colour.name}
          accessibilityRole="radio"
          accessibilityLabel={colour.name}
          aria-checked={colour.value === value}
          feel="tick"
          onPress={() => onChange(colour.value)}
          style={[styles.swatch, theme.dark ? null : { boxShadow: shadows.resting }]}
        >
          <View style={styles.body}>
            <KeepsColour>
              <Lacquer tone={colour.value ?? '#070707'} radius={SIZE / 2} />
            </KeepsColour>
          </View>
        </Press>
      ))}
      {width ? <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: theme.ink }, ring]} /> : null}
    </View>
  );
}

const SIZE = 44;
/** Clear space between a swatch and its ring. */
const GAP = 3.5;
const LINE = 2;
const OUT = GAP + LINE;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  body: { flex: 1, borderRadius: SIZE / 2, overflow: 'hidden' },
  ring: { position: 'absolute', left: -OUT, top: -OUT, width: SIZE + 2 * OUT, height: SIZE + 2 * OUT, borderRadius: SIZE / 2 + OUT, borderWidth: LINE },
});
