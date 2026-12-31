import { useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { alpha, type Feel, isDark, Press, springs, useHover, useTheme } from '../../foundation';
import { Drawn, useDrawing } from './Glyph';
import type { GlyphName } from './glyphs';

export type ActionButtonProps = {
  /** The drawing on it. Change it, and its lines move over into the new one. */
  icon: GlyphName;
  /** What pressing it does, for screen readers: "Lock the door". */
  label: string;
  onPress?: () => void;
  /** For something that is on or off. On, it is filled with the theme's colour. */
  on?: boolean;
  /** `soft` lies in a well, `bare` has nothing around it, `solid` is always filled. */
  kind?: 'soft' | 'bare' | 'solid';
  size?: number;
  /** Corner radius. Round unless you say. */
  radius?: number;
  /** Size of the drawing. Unless you say, a bit less than half the button. */
  iconSize?: number;
  disabled?: boolean;
  /** Played when it is pressed. Name one if the press changes something outside the app, such as a lamp. */
  feel?: Feel;
  style?: StyleProp<ViewStyle>;
};

/** A small button with only an icon. The icon is made of lines, and they rearrange themselves into the next one. */
export function ActionButton({ icon, label, onPress, on, kind = 'soft', size = 48, radius = size / 2, iconSize = size * 0.46, disabled = false, feel, style }: ActionButtonProps) {
  const theme = useTheme();
  const drawing = useDrawing(icon);
  const filled = kind === 'solid' || !!on;
  const { over: near, hover } = useHover();
  const shade = useAnimatedStyle(() => ({ opacity: near.value }));
  const lit = useSharedValue(filled ? 1 : 0);
  const [from, setFrom] = useState({ x: size / 2, y: size / 2 });
  useEffect(() => {
    lit.value = filled ? withSpring(1, springs.settle) : withTiming(0, { duration: 180 });
  }, [filled, lit]);

  // As far as the farthest corner, wherever the finger is.
  const reach = Math.hypot(Math.max(from.x, size - from.x), Math.max(from.y, size - from.y)) + 1;
  const over = useAnimatedStyle(() => ({ opacity: Math.min(1, lit.value * 4) }));
  const spot = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0.001, 0.35 + 0.65 * Math.min(1.1, lit.value)) }] }));

  const hidden = theme.dark && isDark(theme.gloss);
  const [solid, onSolid] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const weight = iconSize > 40 ? 1.7 : iconSize < 18 ? 2.4 : 2;
  const round = { borderRadius: radius, borderCurve: radius < size / 2 ? 'continuous' : 'circular' } as const;
  return (
    <Press
      accessibilityLabel={label}
      aria-pressed={on}
      {...(disabled ? null : hover)}
      disabled={disabled}
      feel={feel}
      hitSlop={Math.max(0, (44 - size) / 2)}
      onPressIn={(e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        setFrom(x || y ? { x, y } : { x: size / 2, y: size / 2 });
      }}
      onPress={onPress}
      style={[{ width: size, height: size }, style]}
    >
      <View pointerEvents="none" style={[styles.face, round, { backgroundColor: kind === 'bare' ? undefined : theme.well }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.press }, shade]} />
        <Drawn drawing={drawing} size={iconSize} color={disabled ? theme.faint : theme.ink} weight={weight} />
      </View>
      {disabled ? null : (
        <Animated.View pointerEvents="none" style={[styles.face, round, over]}>
          <Animated.View
            style={[
              styles.spot,
              { left: from.x - reach, top: from.y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: solid },
              spot,
            ]}
          />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(onSolid, 0.12) }, shade]} />
          <Drawn drawing={drawing} size={iconSize} color={onSolid} weight={weight} />
        </Animated.View>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  face: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  spot: { position: 'absolute' },
});
