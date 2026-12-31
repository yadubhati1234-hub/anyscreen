import { useEffect } from 'react';
import { StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Icon, springs, useTheme } from '../../foundation';

type SuffixProps = { text: string; style: TextStyle; shown: boolean; at: number; top: number; onWidth: (width: number) => void };

/** It is pushed along by the text, a hair behind it. */
export function Suffix({ text, style, shown, at, top, onWidth }: SuffixProps) {
  const { quiet } = useTheme();
  const x = useSharedValue(at);
  const seen = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    x.value = shown && seen.value > 0 ? withSpring(at, springs.track) : at;
    seen.value = withTiming(shown ? 1 : 0, { duration: 120 });
  }, [at, shown, x, seen]);
  const place = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }] }));
  return (
    <Animated.Text
      aria-hidden
      pointerEvents="none"
      maxFontSizeMultiplier={1.4}
      onLayout={(e) => onWidth(e.nativeEvent.layout.width)}
      style={[style, styles.over, { top, color: quiet }, place]}
    >
      {text.replaceAll(' ', '\u00a0')}
    </Animated.Text>
  );
}

/** An eye that is crossed out while it is shut. */
export function Eye({ shut, color }: { shut: boolean; color: string }) {
  const { ground } = useTheme();
  const drawn = useSharedValue(shut ? 1 : 0);
  useEffect(() => {
    drawn.value = withSpring(shut ? 1 : 0, springs.snap);
  }, [shut, drawn]);
  const strike = useAnimatedStyle(() => ({ transform: [{ rotate: '-45deg' }, { scaleX: drawn.value }] }));
  return (
    <View>
      <Icon name="eye" size={24} color={color} />
      {/* The edge in the colour of the page keeps the two drawings apart. */}
      <Animated.View style={[styles.strike, { backgroundColor: color, borderColor: ground }, strike]} />
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', left: 0, top: 0 },
  strike: { position: 'absolute', left: -2, top: 10, width: 28, height: 4, borderTopWidth: 1, borderBottomWidth: 1 },
});
