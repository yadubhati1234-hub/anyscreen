import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, LinearTransition } from 'react-native-reanimated';

import { shadows, springs, tabular, type, useTheme } from '../../foundation';
import type { Day } from './day';

/** Every packed box by its number, as it stands on the cardboard. */
export function Boxes({ day }: { day: Day | null }) {
  const theme = useTheme();
  if (!day) return null;
  const left = day.total - day.boxes.length;
  return (
    <View>
      <Text accessibilityRole="header" style={[type.title, styles.title, { color: theme.ink }]}>
        {left > 0 ? `${left} still to pack` : 'All packed'}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.raised, boxShadow: theme.dark ? undefined : shadows.card }]}>
      {[...day.boxes].reverse().map((box, i) => (
        <Animated.View key={box.number} accessible layout={MAKE_ROOM} entering={FadeInUp.duration(220)} style={[styles.box, i > 0 && styles.ruled, { borderTopColor: theme.line }]}>
          <View style={[styles.tile, { backgroundColor: theme.well }]}>
            <Text allowFontScaling={false} style={[styles.number, tabular, { color: theme.ink }]}>
              {box.number}
            </Text>
          </View>
          <View style={styles.words}>
            <Text style={[type.label, { color: theme.ink }]}>{box.room}</Text>
            <Text numberOfLines={1} style={[type.small, { color: theme.quiet }]}>
              {box.holds}
            </Text>
          </View>
        </Animated.View>
      ))}
      </View>
    </View>
  );
}

const MAKE_ROOM = LinearTransition.springify().mass(1).stiffness(springs.settle.stiffness).damping(springs.settle.damping);

const styles = StyleSheet.create({
  title: { fontSize: 32, lineHeight: 38, fontWeight: '700', marginBottom: 16, paddingHorizontal: 4 },
  card: { borderRadius: 24, borderCurve: 'continuous', paddingHorizontal: 14 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 72 },
  ruled: { borderTopWidth: StyleSheet.hairlineWidth },
  tile: { width: 46, height: 46, borderRadius: 13, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 19, lineHeight: 24, fontWeight: '700', letterSpacing: -0.4 },
  words: { flex: 1, gap: 2 },
});
