import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { springs, type, useTheme } from '../../foundation';

type Saying = { id: number; text: string; wrong: boolean };

/** The words under the line. New ones come up from below and push the old ones out. */
export function Hint({ text, wrong, line }: { text: string; wrong: boolean; line: number }) {
  const [said, setSaid] = useState<Saying[]>([{ id: 0, text, wrong }]);
  const now = said[said.length - 1];
  if (now.text !== text) setSaid([...said, { id: now.id + 1, text, wrong }]);

  const [tall, setTall] = useState(line);
  const height = useSharedValue(line);
  useEffect(() => {
    height.value = withSpring(Math.max(line, tall), springs.snap);
  }, [tall, line, height]);
  const box = useAnimatedStyle(() => ({ height: height.value }));

  return (
    <Animated.View style={[styles.window, box]}>
      {said.map((one, i) => (
        <Words
          key={one.id}
          {...one}
          line={line}
          first={one.id === 0}
          leaving={i < said.length - 1}
          onTall={setTall}
          onGone={() => setSaid((all) => all.filter((other) => other.id !== one.id))}
        />
      ))}
    </Animated.View>
  );
}

type WordsProps = Saying & { line: number; first: boolean; leaving: boolean; onTall: (height: number) => void; onGone: () => void };

function Words({ text, wrong, line, first, leaving, onTall, onGone }: WordsProps) {
  const theme = useTheme();
  /** 1 waits below, 0 is in place, -1 has left at the top. */
  const at = useSharedValue(first ? 0 : 1);
  useEffect(() => {
    at.value = withSpring(leaving ? -1 : 0, springs.snap, (done) => {
      if (done && leaving) scheduleOnRN(onGone);
    });
  }, [leaving, at]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(at.value)), transform: [{ translateY: at.value * line }] }));
  return (
    <Animated.View style={[styles.words, style]} onLayout={(e) => (leaving ? undefined : onTall(e.nativeEvent.layout.height))}>
      <Animated.Text
        aria-hidden
        maxFontSizeMultiplier={1.4}
        style={[wrong ? type.smallLabel : type.small, styles.text, { color: wrong ? theme.bad : theme.quiet }]}
      >
        {text}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, overflow: 'hidden' },
  words: { position: 'absolute', left: 0, right: 0, top: 0 },
  text: { lineHeight: 20 },
});
