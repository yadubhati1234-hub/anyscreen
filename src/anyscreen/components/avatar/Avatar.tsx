import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { springs, useTheme } from '../../foundation';
import { Disc } from './Disc';

export type AvatarProps = {
  /** Gives the initials and their tint, and is what a screen reader says. */
  name: string;
  source?: ImageSourcePropType;
  size?: number;
  /** A full dot for `here`, a hollow one for `away`. */
  status?: 'here' | 'away';
  /** What a screen reader adds for the status. */
  statusLabel?: string;
  /** A line round it, for someone with something new. It takes its room from the inside. */
  ring?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A person: their photo, or until there is one their initials on a tint that is always theirs. */
export function Avatar({ name, source, size = 48, status, statusLabel, ring = false, style }: AvatarProps) {
  const theme = useTheme();
  const line = Math.max(1.5, size * 0.035);
  const inner = ring ? size - 4 * line - 2 : size;
  const r = inner / 2;
  const dot = Math.max(4, size * 0.115);
  // On the edge, halfway between right and down.
  const at = r * Math.SQRT1_2;
  const gap = Math.max(1.5, size * 0.04);

  const seen = useSharedValue(status ? 1 : 0);
  useEffect(() => {
    seen.value = withSpring(status ? 1 : 0, status ? springs.pop : springs.snap);
  }, [status, seen]);
  const bite = useDerivedValue(() => ({ x: at, y: at, r: Math.max(0, seen.value) * (dot + gap) }));
  const grown = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0, seen.value) }] }));

  const middle = size / 2 + at - dot;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={status ? `${name}, ${statusLabel ?? status}` : name}
      style={[styles.root, { width: size, height: size }, style]}
    >
      <Disc name={name} source={source} size={inner} bite={bite} />
      {ring ? (
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Circle cx={size / 2} cy={size / 2} r={(size - line) / 2} fill="none" stroke={theme.slab} strokeWidth={line} />
        </Svg>
      ) : null}
      <Animated.View
        style={[
          { position: 'absolute', left: middle, top: middle, width: dot * 2, height: dot * 2, borderRadius: dot },
          status === 'away' ? { borderWidth: dot * 0.48, borderColor: theme.quiet } : { backgroundColor: theme.good },
          grown,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { alignItems: 'center', justifyContent: 'center' } });
