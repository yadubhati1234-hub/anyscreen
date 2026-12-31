import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '../../foundation';
import { dotAt, rowOf } from './dots';

export type PageDotsProps = {
  count: number;
  /** Where the pages stand, also between two of them. */
  at: SharedValue<number>;
  /** Height of a dot. */
  size?: number;
  color?: string;
  /** A tap on the row, by the page whose dot is nearest. */
  onPick?: (page: number) => void;
  style?: StyleProp<ViewStyle>;
};

/** Which page you are on. The long dot hands its length to the next one as the pages move. */
export function PageDots({ count, at, size = 8, color, onPick, style }: PageDotsProps) {
  const theme = useTheme();
  if (count < 2) return null;
  const row = (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={[{ width: rowOf(count) * size, height: size }, onPick ? null : style]}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} i={i} count={count} at={at} size={size} color={color ?? theme.ink} />
      ))}
    </View>
  );
  if (!onPick) return row;
  return (
    <Pressable
      focusable={false}
      aria-hidden
      hitSlop={14}
      onPress={(e) => {
        const { locationX, offsetX } = e.nativeEvent as unknown as { locationX?: number; offsetX?: number };
        const x = (locationX ?? offsetX ?? 0) / (rowOf(count) * size);
        onPick(Math.min(count - 1, Math.max(0, Math.floor(x * count))));
      }}
      style={style}
    >
      <View style={{ pointerEvents: 'none' }}>{row}</View>
    </Pressable>
  );
}

function Dot({ i, count, at, size, color }: { i: number; count: number; at: SharedValue<number>; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const d = dotAt(i, at.value, count);
    return { width: d.width * size, opacity: d.scale ? 0.22 + 0.78 * d.on : 0, transform: [{ translateX: d.x * size }, { scale: Math.max(0.01, d.scale) }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}
