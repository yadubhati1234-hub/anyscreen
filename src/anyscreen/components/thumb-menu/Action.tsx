import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';

import { Icon, type IconName, progress, Slab, springs, type, useTheme } from '../../foundation';
import { BED, PAD, ROW } from './card';

type ActionProps = {
  i: number;
  icon: IconName;
  label: string;
  detail?: string;
  right: boolean;
  open: SharedValue<number>;
  /** The action a finger points at, or -1. */
  pointed: SharedValue<number>;
  /** The one that was picked. Its icon has left for the button. */
  picked: SharedValue<number>;
  onPress: () => void;
};

/** One row of the card. The icon stands on the side of the button, and the words where no thumb covers them. */
export function Action({ i, icon, label, detail, right, open, pointed, picked, onPress }: ActionProps) {
  const theme = useTheme();
  const hot = useDerivedValue(() => withSpring(pointed.value === i ? 1 : 0, springs.snap));
  // The lowest is there first, and each one above it a moment later.
  const come = useAnimatedStyle(() => {
    const there = progress(open.value, 0.3 + 0.1 * i, 0.72 + 0.07 * i);
    return { opacity: there, transform: [{ translateY: 10 * (1 - there) }, { scale: 0.94 + 0.06 * there }] };
  });
  const bed = useAnimatedStyle(() => ({ opacity: picked.value === i ? 0 : 1, transform: [{ scale: 1 + 0.1 * hot.value }] }));
  const lit = useAnimatedStyle(() => ({ opacity: hot.value }));
  const lean = useAnimatedStyle(() => ({ transform: [{ translateX: (right ? -5 : 5) * hot.value }] }));

  return (
    <Animated.View
      accessible
      accessibilityRole="menuitem"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onPress}
      style={[styles.row, { flexDirection: right ? 'row-reverse' : 'row' }, come]}
    >
      <Animated.View style={[styles.bed, { backgroundColor: theme.wash }, bed]}>
        <Icon name={icon} size={22} color={theme.tint} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.lit, lit]}>
          <Slab radius={BED / 2} />
          <View>
            <Icon name={icon} size={22} color={theme.onSlab} />
          </View>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[{ alignItems: right ? 'flex-end' : 'flex-start' }, lean]}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.label, styles.label, { color: theme.ink }]}>
          {label}
        </Text>
        {detail ? (
          <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.detail, { color: theme.quiet }]}>
            {detail}
          </Text>
        ) : null}
      </Animated.View>
      <View style={styles.end} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { height: ROW, alignItems: 'center', gap: 13, paddingHorizontal: (ROW - BED) / 2, marginHorizontal: PAD },
  bed: { width: BED, height: BED, borderRadius: BED / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  lit: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 16.5, lineHeight: 21 },
  detail: { fontSize: 13, lineHeight: 17 },
  end: { width: 4 },
});
