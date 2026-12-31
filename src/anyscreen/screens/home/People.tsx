import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Avatar } from '../../components/avatar';
import { shadows, type, useTheme } from '../../foundation';
import type { Day } from './day';

/** Who is coming, and what each of them does. */
export function People({ day }: { day: Day | null }) {
  const theme = useTheme();
  if (!day) return null;
  return (
    <View>
      <Text accessibilityRole="header" style={[type.title, styles.title, { color: theme.ink }]}>{day.helpers.length} are helping</Text>
      <View style={[styles.people, { backgroundColor: theme.raised, boxShadow: theme.dark ? undefined : shadows.card }]}>
      {day.helpers.map((helper, i) => (
        <Animated.View key={helper.id ?? helper.name} accessible entering={FadeInUp.duration(220)} style={[styles.person, i > 0 && styles.ruled, { borderTopColor: theme.line }]}>
          <Avatar {...helper} size={48} />
          <View style={styles.words}>
            <Text numberOfLines={1} style={[type.label, { color: theme.ink }]}>
              {helper.name}
            </Text>
            <Text style={[type.small, { color: theme.quiet }]}>{helper.does}</Text>
          </View>
        </Animated.View>
      ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 32, lineHeight: 38, fontWeight: '700', marginBottom: 16, paddingHorizontal: 4 },
  people: { borderRadius: 24, borderCurve: 'continuous', paddingHorizontal: 14 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 76 },
  ruled: { borderTopWidth: StyleSheet.hairlineWidth },
  words: { flex: 1, gap: 2 },
});
