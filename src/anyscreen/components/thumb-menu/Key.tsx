import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Icon, type IconName, shadows, Slab, useTheme } from '../../foundation';

type KeyProps = {
  icon: IconName;
  size: number;
  /** 0 is the button at rest. At 1 it has given its colour to the card and shows a cross. */
  turned: SharedValue<number>;
  press: SharedValue<number>;
  over: SharedValue<number>;
};

/** What the button looks like. It is drawn twice: once in the page, and once over it while the menu is open. */
export function Key({ icon, size, turned, press, over }: KeyProps) {
  const theme = useTheme();
  // A plus is a cross already, seen from an eighth of a turn away.
  const plus = icon === 'plus';
  const give = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.08 * press.value + 0.045 * over.value * (1 - press.value) * (1 - turned.value) }] }));
  const lit = useAnimatedStyle(() => ({ opacity: 1 - turned.value }));
  const plain = useAnimatedStyle(() => ({ opacity: turned.value }));
  const before = useAnimatedStyle(() => ({
    opacity: 1 - turned.value,
    transform: [{ rotate: `${turned.value * (plus ? 135 : 90)}deg` }],
  }));
  const after = useAnimatedStyle(() => ({
    opacity: turned.value,
    transform: [{ rotate: `${(turned.value - 1) * (plus ? 135 : 90)}deg` }],
  }));
  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <Animated.View style={[round, { boxShadow: theme.dark ? undefined : shadows.lifted }, give]}>
      <View style={[styles.clip, round]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.raised }]} />
        <Animated.View style={[StyleSheet.absoluteFill, lit]}>
          <Slab radius={size / 2} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, boxShadow: theme.dark ? RIM : undefined }, plain]} />
        <Animated.View style={before}>
          <Icon name={icon} size={size * 0.44} color={theme.onSlab} />
        </Animated.View>
        <Animated.View style={[styles.after, after]}>
          <Icon name="close" size={size * 0.44} color={theme.ink} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

export const RIM = 'inset 0px 0px 0px 0.5px rgba(255,255,255,0.14)';

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  after: { position: 'absolute' },
});
