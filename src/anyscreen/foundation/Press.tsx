import { type ReactNode, type Ref, useState } from 'react';
import { type HostInstance, Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha } from './colour';
import { type Feel, play } from './haptics';
import { clamp } from './math';
import { springs } from './motion';
import { useTheme } from './theme';
import { useHover } from './useHover';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Played when the press goes through. Off unless you name one: most taps don't need it. */
  feel?: Feel;
  /**
   * For a row of a list: it stays where it is and gets a breath of ink instead, under the mouse and under the finger.
   * This is the shape of it, such as `{ left: 6, right: 6, borderRadius: 14 }`.
   */
  row?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  /** For measuring it, for example to let a `Dialog` grow out of it. */
  ref?: Ref<HostInstance>;
  children: ReactNode;
};

/**
 * A button that gives under the finger. It sinks by the same few points whatever its width,
 * so a wide button doesn't lurch and a small one still moves. Small ones also rise a little towards a mouse,
 * and a `row` lights up.
 */
export function Press({ feel, row, style, children, onPressIn, onPressOut, onPress, onLayout, disabled, accessibilityState: state, ...rest }: PressProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(200);
  const down = useSharedValue(0);
  const least = row ? 1 : clamp(1 - 7 / width, 0.9, 0.98);
  const { over, hover } = useHover();
  const rise = width < 140 && !disabled && !row ? 2.5 / width : 0;
  const give = useAnimatedStyle(() => ({ transform: [{ scale: 1 - (1 - least) * down.value + rise * over.value * (1 - down.value) }] }));
  const lit = useAnimatedStyle(() => ({ opacity: disabled ? 0 : Math.min(1, 0.5 * over.value + 0.5 * down.value) }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      // A browser only hears the aria names, and a phone knows both.
      aria-disabled={!!disabled || state?.disabled}
      aria-checked={state?.checked}
      aria-selected={state?.selected}
      aria-expanded={state?.expanded}
      aria-busy={state?.busy}
      {...hover}
      {...rest}
      disabled={disabled}
      onLayout={(e) => {
        setWidth(e.nativeEvent.layout.width);
        onLayout?.(e);
      }}
      onPressIn={(e) => {
        down.value = withSpring(1, springs.track);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        down.value = withSpring(0, springs.settle);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feel) play(feel);
        onPress?.(e);
      }}
      style={[style, give]}
    >
      {row ? <Animated.View style={[styles.lit, { backgroundColor: alpha(theme.ink, theme.dark ? 0.12 : 0.075) }, row, lit]} /> : null}
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({ lit: { ...StyleSheet.absoluteFill, borderCurve: 'continuous', pointerEvents: 'none' } });
