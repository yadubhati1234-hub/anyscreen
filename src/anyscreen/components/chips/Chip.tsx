import type { ReactNode } from 'react';
import { I18nManager, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha, Icon, type IconName, play, Roll, roomFor, Slab, spring, springs, type, useHover, useTheme } from '../../foundation';
import type { Drop } from './drop';
import { type Place, reachOf } from './flow';

/** One of our icons by name, or your own drawing. */
export type ChipIcon = IconName | ((mark: { size: number; color: string }) => ReactNode);

type ChipProps = {
  label: string;
  icon?: ChipIcon;
  count?: number;
  disabled: boolean;
  chosen: boolean;
  /** One of several, or the only one. */
  role: 'checkbox' | 'radio';
  drop: Drop;
  index: number;
  places: SharedValue<Place[]>;
  height: number;
  room: number;
  haptics: boolean;
  onPress: () => void;
  onWidth: (width: number) => void;
};

/** A word on paper. The colour that covers it carries the same word in its own ink, so the two change at its edge. */
export function Chip({ label, icon, count, disabled, chosen, role, drop, index, places, height, room, haptics, onPress, onWidth }: ChipProps) {
  const theme = useTheme();
  const { flood, spot } = drop;
  const { over, hover } = useHover();
  const press = useSharedValue(0);
  // `Roll` leaves the phone's text size to us.
  const size = type.small.fontSize * Math.min(1.4, useWindowDimensions().fontScale);

  const place = useAnimatedStyle(() => {
    const at = places.value[index];
    if (!at) return { opacity: 0 };
    return {
      opacity: 1,
      width: at.width,
      transform: [{ translateX: I18nManager.isRTL ? -at.x : at.x }, { translateY: at.y }, { scale: 1 - 0.05 * press.value }],
    };
  });
  // A round hole that opens from the finger. What is seen through it stands still.
  const hole = useAnimatedStyle(() => {
    const { x, y } = spot.value;
    const scale = (flood.value * reachOf(x, y, places.value[index]?.width ?? 0, height)) / HOLE;
    return { opacity: scale > 0.015 ? 1 : 0, transform: [{ translateX: x - HOLE }, { translateY: y - HOLE }, { scale: Math.max(scale, 0.01) }] };
  });
  const seen = useAnimatedStyle(() => {
    const { x, y } = spot.value;
    const width = places.value[index]?.width ?? 0;
    const scale = Math.max((flood.value * reachOf(x, y, width, height)) / HOLE, 0.01);
    return { width, transform: [{ scale: 1 / scale }, { translateX: -x }, { translateY: -y }] };
  });

  const shade = useAnimatedStyle(() => ({ opacity: over.value }));

  const words = (color: string, quiet: string) => (
    <>
      {typeof icon === 'function' ? icon({ size: 18, color }) : icon ? <Icon name={icon} size={18} color={color} weight={2.2} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[type.smallLabel, styles.label, { color }]}>
        {label}
      </Text>
      {count === undefined ? null : (
        <Roll text={String(count)} value={count} size={size} weight={type.small.fontWeight} color={quiet} style={[styles.count, { width: roomFor(String(count), size) }]} />
      )}
    </>
  );
  const inner = [styles.words, { height, maxWidth: room > 0 && Number.isFinite(room) ? room : undefined }];

  return (
    <Animated.View style={[styles.place, { height }, place]}>
      <AnimatedPressable
        accessibilityRole={role}
        accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
        accessibilityState={{ checked: chosen, disabled }}
        aria-checked={chosen}
        aria-disabled={disabled}
        disabled={disabled}
        hitSlop={{ top: (44 - height) / 2, bottom: (44 - height) / 2 }}
        onPressIn={(e) => {
          // In the middle of running, it goes on from where it came from.
          if (flood.value < 0.02 || flood.value > 0.98) spot.value = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY };
          // A first drop under the finger, or the edges drying.
          flood.value = withSpring(chosen ? 0.94 : 0.16, springs.track);
          press.value = withSpring(1, springs.track);
        }}
        onPressOut={() => {
          flood.value = withSpring(chosen ? 1 : 0, chosen ? FLOOD : DRAIN);
          press.value = withSpring(0, springs.pop);
        }}
        {...hover}
        onPress={() => {
          if (haptics) play('tick');
          onPress();
        }}
        style={[styles.body, FADE, { borderRadius: height / 2, backgroundColor: theme.dark ? alpha(theme.ink, 0.09) : theme.raised, boxShadow: `inset 0px 0px 0px 1px ${theme.dark ? alpha(theme.ink, 0.1) : theme.line}` }, disabled && styles.off]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(theme.ink, 0.05) }, shade]} />
        {/* The finger has to be measured from the chip, not from the word it is on. */}
        <View pointerEvents="none" style={styles.free}>
          <View style={inner} onLayout={(e) => onWidth(Math.ceil(e.nativeEvent.layout.width))}>
            {words(theme.ink, theme.quiet)}
          </View>
        </View>
        <Animated.View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.hole, hole]}>
          <Animated.View style={[styles.seen, { height }, seen]}>
            <Slab radius={height / 2} />
            <View style={styles.free}>
              <View style={inner}>{words(theme.onSlab, theme.onSlab)}</View>
            </View>
          </Animated.View>
        </Animated.View>
      </AnimatedPressable>
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const FADE = { transitionProperty: 'opacity' as const, transitionDuration: 160 };

/** The radius of the hole at full size. Larger than most chips, so that it is only ever made smaller. */
const HOLE = 160;
/** Fast at first and slower as it spreads thin. It never comes back from the edge. */
export const FLOOD = spring(0.46, 1);
export const DRAIN = spring(0.36, 1);

const styles = StyleSheet.create({
  place: { position: 'absolute', start: 0, top: 0 },
  body: { flex: 1, overflow: 'hidden', userSelect: 'none' },
  off: { opacity: 0.38 },
  words: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16 },
  // So wide that the words take the room they need, and not what the chip has at the moment.
  free: { position: 'absolute', start: 0, top: 0, width: 2000, flexDirection: 'row' },
  label: { flexShrink: 1 },
  // Browsers round a line of this height the other way, and the number would stand above the word.
  count: { top: Platform.OS === 'web' ? 1 : 0 },
  hole: { position: 'absolute', left: 0, top: 0, width: HOLE * 2, height: HOLE * 2, borderRadius: HOLE, overflow: 'hidden' },
  seen: { position: 'absolute', left: HOLE, top: HOLE, transformOrigin: 'top left' },
});
