import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { isDark, Press, RollingNumber, shadows, spring, tabular, type, useTheme } from '../../foundation';
import { Sparkline } from '../sparkline';
import { changeOf, percent } from './change';

export type MetricCardProps = {
  /** What is counted: "Cups". */
  label: string;
  value: number;
  /** How the number is written. Whole, with commas, unless you say. */
  format?: (value: number) => string;
  /** What it was before, to compare with. */
  before?: number;
  /** What it is compared with, as it follows the change: "than last week". */
  than?: string;
  /** Up to now. The last one is the value. */
  values?: readonly number[];
  /** What each of the `values` belongs to: "Mon", "Tue". Shown while a finger slides over the line. */
  names?: readonly string[];
  kind?: 'bars' | 'line';
  /** Which way is good news. The change is green when it goes there and red when it doesn't. */
  better?: 'more' | 'less';
  /** The one card that matters most is filled with the theme's colour. */
  strong?: boolean;
  onPress?: () => void;
  words?: { more: string; less: string; same: string };
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const ENGLISH = { more: 'more', less: 'less', same: 'The same' };
const plain = (n: number) => Math.round(n).toLocaleString('en');
const TURN = spring(0.5, 0.7);

/** One number, where it is going, and how it got there. Slide over the drawing to read any earlier one. */
export function MetricCard({ label, value, format = plain, before, than = '', values, names, kind = 'bars', better = 'more', strong = false, onPress, words = ENGLISH, haptics = true, style }: MetricCardProps) {
  const theme = useTheme();
  const hidden = theme.dark && isDark(theme.gloss);
  const [solid, onSolid] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const [ground, ink, quiet] = strong ? [solid, onSolid, onSolid] : [theme.raised, theme.ink, theme.quiet];
  const [width, setWidth] = useState(0);
  const [tall, setTall] = useState(0);
  const [read, setRead] = useState<number | null>(null);
  const shown = read === null || !values ? value : values[read];
  /** The bar that the number is about, where it is one of them and not their sum. */
  const where = values?.lastIndexOf(value) ?? -1;
  const change = before === undefined ? null : changeOf(value, before);
  const text = format(shown);
  // The longest number it will have to show decides the size, so that nothing jumps while it is read.
  const longest = Math.max(text.length, ...(values ?? []).map((v) => format(v).length), format(value).length);
  const size = Math.min(strong ? 76 : 44, (width - 36) / (longest * 0.6));

  const mood = strong ? onSolid : !change ? theme.quiet : change > 0 === (better === 'more') ? theme.good : theme.bad;
  const says = change === null ? '' : Math.abs(change) < 0.0005 ? `${words.same} ${than}`.trim() : `${percent(change)} ${change > 0 ? words.more : words.less} ${than}`.trim();
  const inside = (
    <>
      <View accessible accessibilityLabel={`${label}: ${format(value)}. ${says}`}>
        <Text numberOfLines={1} style={[type.smallLabel, { color: quiet, opacity: strong ? 0.8 : 1 }]}>{read === null ? label : (names?.[read] ?? label)}</Text>
        <View style={[styles.number, { minHeight: size * 1.15 }]}>{width ? <RollingNumber text={text} size={size} weight="700" color={ink} live={read !== null} /> : null}</View>
        {says ? (
          <View style={styles.change}>
            {change ? <Arrow up={change > 0} color={mood} /> : null}
            <Text style={[type.caption, tabular, styles.says, { color: mood }]}>{says}</Text>
          </View>
        ) : null}
      </View>
      {values && width ? (
        <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={styles.drawing}>
          {tall ? <Sparkline label={says || label} values={values} kind={kind} area width={width - 36} height={Math.min(180, tall)} thickness={3} mark={kind === 'bars' && where >= 0 ? where : undefined} color={strong ? onSolid : theme.tint} onRead={setRead} haptics={haptics} /> : null}
        </View>
      ) : null}
      {names && width > 260 ? (
        <View aria-hidden style={styles.ends}>
          {[names[0], names[names.length - 1]].map((name) => (
            <Text key={name} style={[type.caption, tabular, { color: quiet, opacity: strong ? 0.8 : 1 }]}>{name}</Text>
          ))}
        </View>
      ) : null}
    </>
  );
  const look = [styles.card, { backgroundColor: ground, boxShadow: theme.dark || strong ? undefined : shadows.card }, style];
  const measure = (e: { nativeEvent: { layout: { width: number } } }) => setWidth(e.nativeEvent.layout.width);
  return onPress ? (
    <Press accessibilityLabel={`${label}: ${format(value)}. ${says}`} onPress={onPress} onLayout={measure} style={look}>
      {inside}
    </Press>
  ) : (
    <View onLayout={measure} style={look}>
      {inside}
    </View>
  );
}

/** It turns over when the direction changes, so a card that was good news is seen to tip. */
function Arrow({ up, color }: { up: boolean; color: string }) {
  const t = useSharedValue(up ? 0 : 1);
  useEffect(() => {
    t.value = withSpring(up ? 0 : 1, TURN);
  }, [up, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 180}deg` }] }));
  return (
    <Animated.View style={[styles.arrow, style]}>
      <Svg width={12} height={12} viewBox="0 0 12 12">
        <Path d="M6 1.6 11 10H1Z" fill={color} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 24, padding: 18 },
  number: { marginTop: 8, marginBottom: 6, justifyContent: 'center' },
  change: { flexDirection: 'row', gap: 6 },
  says: { flex: 1 },
  arrow: { width: 12, height: 12, marginTop: 2.5 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  drawing: { marginTop: 16, flex: 1, minHeight: 44, justifyContent: 'flex-end' },
});
