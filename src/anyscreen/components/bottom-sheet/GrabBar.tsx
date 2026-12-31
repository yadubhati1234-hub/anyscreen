import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '../../foundation';

type GrabBarProps = {
  /** -1 to 1. Which way the sheet would leave if it were let go: down, not at all, or up. */
  bend: SharedValue<number>;
  label: string;
  /** Everything the sheet can do, for screen readers. */
  actions: { label: string; run: () => void }[];
  onPress: () => void;
};

/**
 * Two halves on a hinge. They lie flat while letting go would change nothing, and bend into an arrow once the sheet
 * has been pulled far enough to go somewhere else.
 */
export function GrabBar({ bend, label, actions, onPress }: GrabBarProps) {
  const theme = useTheme();
  const colors = [theme.ink, theme.faint, theme.ink];
  const left = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(bend.value, [-1, 0, 1], colors),
    transform: [{ rotate: `${bend.value * -ANGLE}deg` }],
  }));
  const right = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(bend.value, [-1, 0, 1], colors),
    transform: [{ rotate: `${bend.value * ANGLE}deg` }],
  }));
  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityActions={actions.map((a, i) => ({ name: String(i), label: a.label }))}
        onAccessibilityAction={(e) => actions[Number(e.nativeEvent.actionName)]?.run()}
        onPress={onPress}
        style={styles.target}
      >
        <Animated.View style={[styles.half, styles.left, left]} />
        <Animated.View style={[styles.half, styles.right, right]} />
      </Pressable>
    </View>
  );
}

const THICK = 5;
const HALF = 20;
const ANGLE = 17;

const styles = StyleSheet.create({
  // The target is 44 high and hangs over what is below it, so that the bar takes up only half of that.
  root: { height: 22, alignItems: 'center', zIndex: 1, pointerEvents: 'box-none' },
  target: { width: 96, height: 44 },
  half: { position: 'absolute', top: 9, width: HALF, height: THICK, borderRadius: THICK / 2 },
  // Both turn about the same point, the middle of the rounded ends that lie on top of each other.
  left: { right: 48 - THICK / 2, transformOrigin: [HALF - THICK / 2, THICK / 2, 0] },
  right: { left: 48 - THICK / 2, transformOrigin: [THICK / 2, THICK / 2, 0] },
});
