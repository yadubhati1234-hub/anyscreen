import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { heardAs, Press, spring, tabular, type, useTheme } from '../../foundation';
import { Glyph } from '../action-button';

export type StepsProps = {
  /** What each step is about, in a word or two. */
  steps: readonly string[];
  /** The step someone is on, from 0. One more than the last, and all of them are done. */
  at: number;
  /** Lets them go back to a step that is done. */
  onStep?: (step: number) => void;
  size?: number;
  /** Leave out the words below, on a narrow bar. */
  bare?: boolean;
  /** How a screen reader says where someone is. */
  say?: (step: number, of: number, name: string) => string;
  style?: StyleProp<ViewStyle>;
};

const GO = spring(0.5, 0.92);

/** How far along something with several steps is. One line runs through all of them, and what it has passed is done. */
export function Steps({ steps, at, onStep, size = 34, bare = false, say = (n, of, name) => (name ? `Step ${n} of ${of}, ${name}` : `All ${of} steps done`), style }: StepsProps) {
  const theme = useTheme();
  const [solid, onSolid] = [theme.slab, theme.onSlab];
  const [width, setWidth] = useState(0);
  const now = useSharedValue(at);
  useEffect(() => {
    now.value = withSpring(at, GO);
  }, [at, now]);

  const last = steps.length - 1;
  const gap = last ? (width - size) / last : 0;
  const run = useAnimatedStyle(() => ({ width: Math.min(last, Math.max(0, now.value)) * gap }));
  return (
    <View
      accessible={!onStep}
      accessibilityRole="progressbar"
      accessibilityLabel={say(Math.min(at + 1, steps.length), steps.length, steps[at] ?? '')}
      {...heardAs({ min: 0, max: steps.length, now: at })}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={style}
    >
      <View style={{ height: size }}>
        <View style={[styles.line, { left: size / 2, right: size / 2, top: size / 2 - 1.5, backgroundColor: theme.press }]} />
        <Animated.View style={[styles.line, { left: size / 2, top: size / 2 - 1.5, backgroundColor: solid }, run]} />
        {width
          ? steps.map((s, i) => (
              <Stop key={s} i={i} name={s} now={now} at={at} x={i * gap} size={size} solid={solid} onSolid={onSolid} onPress={onStep && i < at && at <= last ? () => onStep(i) : undefined} />
            ))
          : null}
      </View>
      {bare ? null : (
        <View style={styles.names}>
          {width ? steps.map((s, i) => <Name key={s} i={i} last={last} text={s} now={now} x={size / 2 + i * gap} width={width} />) : null}
        </View>
      )}
    </View>
  );
}

type StopProps = { i: number; name: string; now: SharedValue<number>; at: number; x: number; size: number; solid: string; onSolid: string; onPress?: () => void };

/** The ring closes as the line reaches it, and fills once it has been passed. */
function Stop({ i, name, now, at, x, size, solid, onSolid, onPress }: StopProps) {
  const theme = useTheme();
  const done = i < at;
  const reached = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, now.value - i + 1) ** 6) }));
  const full = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, now.value - i));
    return { opacity: Math.min(1, t * 3), transform: [{ scale: 0.4 + 0.6 * Math.min(1, t * 1.6) }] };
  });
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Press accessibilityLabel={name} disabled={!onPress} onPress={onPress} hitSlop={6} style={[styles.stop, round, { left: x, backgroundColor: theme.ground }]}>
      <View style={[StyleSheet.absoluteFill, round, { backgroundColor: theme.press }]} />
      <Animated.View style={[StyleSheet.absoluteFill, round, { backgroundColor: theme.ground, borderColor: solid, borderWidth: 3 }, reached]} />
      <Animated.View style={[StyleSheet.absoluteFill, round, { backgroundColor: solid }, full]} />
      {done ? <Glyph name="check" size={size * 0.56} color={onSolid} weight={2.6} /> : <Text allowFontScaling={false} style={[type.smallLabel, tabular, { color: i === at ? theme.ink : theme.quiet, fontSize: size * 0.44 }]}>{i + 1}</Text>}
    </Press>
  );
}

function Name({ i, last, text, now, x, width }: { i: number; last: number; text: string; now: SharedValue<number>; x: number; width: number }) {
  const theme = useTheme();
  const [own, setOwn] = useState(0);
  // Centred under its stop, and flush with the edge at either end.
  const left = i === 0 ? 0 : i === last ? width - own : x - own / 2;
  const style = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * Math.max(0, 1 - Math.abs(now.value - i)) }));
  return (
    <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.2} onLayout={(e) => setOwn(e.nativeEvent.layout.width)} style={[type.caption, styles.name, { left, color: theme.ink }, own ? style : styles.away]}>
      {text}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  line: { position: 'absolute', height: 3 },
  stop: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'center' },
  names: { height: 20, marginTop: 8 },
  name: { position: 'absolute', top: 0 },
  away: { opacity: 0 },
});
