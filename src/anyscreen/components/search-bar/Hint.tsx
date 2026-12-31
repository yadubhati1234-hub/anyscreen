import { useState } from 'react';
import { I18nManager, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { alpha, clamp, gradient, progress, useTheme } from '../../foundation';

type HintProps = {
  text: string;
  /** How much room there is for it, while the well opens and closes. */
  room: SharedValue<number>;
  height: number;
};

/** The placeholder. Short of room it gets smaller along with the well, and only what still doesn't fit fades out. */
export function Hint({ text, room, height }: HintProps) {
  const theme = useTheme();
  const [long, setLong] = useState(0);
  const words = useAnimatedStyle(() => ({ transform: [{ scale: long ? clamp(room.value / long, LEAST, 1) : 1 }] }), [long]);
  const end = useAnimatedStyle(
    () => ({
      opacity: progress(long * LEAST - room.value, 0, 8),
      transform: [{ translateX: (room.value - FADE) * (I18nManager.isRTL ? -1 : 1) }],
    }),
    [long],
  );
  const way = I18nManager.isRTL ? 270 : 90;
  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.line, { height }]}>
      <Animated.View style={[styles.words, words]}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.4} onLayout={(e) => setLong(e.nativeEvent.layout.width)} style={[styles.text, { color: theme.quiet }]}>
          {text}
        </Text>
      </Animated.View>
      <Animated.View style={[styles.end, end]}>
        <View style={[styles.fade, gradient(`linear-gradient(${way}deg, ${alpha(theme.well, 0)} 0%, ${theme.well} 100%)`)]} />
        <View style={[styles.rest, { backgroundColor: theme.well }]} />
      </Animated.View>
    </View>
  );
}

/** The type of the whole field. */
export const letters = { fontSize: 19, fontWeight: '500', letterSpacing: -0.3, includeFontPadding: false } as const;

/** About 15 points. Any smaller and it would look like another kind of text. */
const LEAST = 0.8;
const FADE = 44;

const styles = StyleSheet.create({
  // Wider than any placeholder, so that the words take the room they need. The well cuts it off.
  line: { position: 'absolute', start: 0, top: 0, width: 2000, justifyContent: 'center' },
  words: { alignSelf: 'flex-start', transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
  text: { ...letters, lineHeight: 26 },
  end: { position: 'absolute', start: 0, top: 0, bottom: 0, width: 2000, flexDirection: 'row' },
  fade: { width: FADE },
  // Behind the fade there may be more words.
  rest: { flex: 1 },
});
