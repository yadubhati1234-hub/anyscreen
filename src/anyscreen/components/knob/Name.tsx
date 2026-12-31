import { memo, useEffect } from 'react';
import { StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { ltr, springs, tabular } from '../../foundation';

type NameProps = {
  name: string;
  value: string;
  /** The value has taken the place of the name. */
  reading: boolean;
  align: 'left' | 'center';
  size: number;
  color: string;
};

/** One line for two texts. The letters of one leave upwards one after the other, and those of the other come up behind them. */
export const Name = memo(function Name({ name, value, reading, align, size, color }: NameProps) {
  const line = Math.round(size * 1.34);
  const look: TextStyle = { fontSize: size, lineHeight: line, color, fontWeight: '600', letterSpacing: -0.1 };
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.line, { height: line }, ltr]}>
      <Row text={name} there={!reading} from={-1} align={align} look={look} line={line} />
      <Row text={value} there={reading} from={1} align={align} look={look} line={line} />
    </View>
  );
});

type RowProps = { text: string; there: boolean; from: -1 | 1; align: 'left' | 'center'; look: TextStyle; line: number };

function Row({ text, there, from, align, look, line }: RowProps) {
  return (
    <View style={[styles.row, { justifyContent: align === 'left' ? 'flex-start' : 'center' }]}>
      {[...text].map((char, i) => (
        // By place and not by letter: a digit that changes while the knob turns changes at once.
        <Letter key={i} char={char} turn={i} there={there} from={from} look={look} line={line} />
      ))}
    </View>
  );
}

type LetterProps = { char: string; turn: number; there: boolean; from: -1 | 1; look: TextStyle; line: number };

const Letter = memo(function Letter({ char, turn, there, from, look, line }: LetterProps) {
  const away = useSharedValue(there ? 0 : 1);
  useEffect(() => {
    away.value = withDelay(turn * STAGGER, withSpring(there ? 0 : 1, springs.snap));
  }, [there, turn, away]);
  const roll = useAnimatedStyle(() => ({
    opacity: 1 - away.value,
    transform: [{ translateY: from * away.value * line * 0.8 }],
  }));
  return (
    <Animated.Text maxFontSizeMultiplier={1.2} style={[look, tabular, styles.letter, roll]}>
      {char === ' ' ? '\u00a0' : char}
    </Animated.Text>
  );
});

/** Milliseconds from one letter to the next. */
const STAGGER = 17;

const styles = StyleSheet.create({
  line: { alignSelf: 'stretch', overflow: 'hidden' },
  row: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  letter: { includeFontPadding: false },
});
