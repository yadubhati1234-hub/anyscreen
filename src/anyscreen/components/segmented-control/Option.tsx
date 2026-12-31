import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';

import { springs, useHover, useTheme } from '../../foundation';

type OptionProps = ViewProps & {
  i: number;
  /** The option that a finger is on, or -1. */
  pressed: SharedValue<number>;
  chosen: boolean;
  radius: number;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A word on the track. It answers a finger, and a mouse, before the thumb gets there. */
export function Option({ i, pressed, chosen, radius, style, children, ...rest }: OptionProps) {
  const theme = useTheme();
  const { over, hover } = useHover();
  const down = useDerivedValue(() => withSpring(pressed.value === i ? 1 : 0, springs.track));
  const bed = useAnimatedStyle(() => ({ opacity: chosen ? 0 : Math.max(down.value, over.value * 0.6) }));
  const give = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.05 * down.value }] }));
  return (
    <View {...rest} {...hover} style={style}>
      <Animated.View style={[styles.bed, { borderRadius: radius, backgroundColor: theme.press }, bed]} />
      <Animated.View style={give}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bed: { position: 'absolute', left: 2, right: 2, top: 6, bottom: 6 },
});
