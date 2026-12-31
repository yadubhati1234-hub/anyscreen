import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { play, Press, useHover, useTheme } from '../../foundation';
import { Glyph } from '../action-button';

export type CopyButtonProps = {
  /** What is copied. */
  value: string;
  /** Puts it on the clipboard, for example `Clipboard.setStringAsync` from expo-clipboard. Give `false` or throw if that failed. */
  onCopy: (value: string) => unknown;
  /** What it is, for screen readers: "Copy the account number". */
  label: string;
  /** Read out when it is done. */
  copied?: string;
  /** The value as it should be seen. The whole row can then be pressed, and a print of it lifts off as it is copied. */
  children?: ReactNode;
  /** Size of the icon. */
  size?: number;
  color?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Copies something and says so. With the text inside it, a print of the text comes off and goes up, and the text stays. */
export function CopyButton({ value, onCopy, label, copied = 'Copied', children, size = 22, color, haptics = true, style }: CopyButtonProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const ink = color ?? theme.ink;
  const { over, hover } = useHover();
  const near = useAnimatedStyle(() => ({ opacity: over.value }));
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const lift = useSharedValue(1);
  const print = useAnimatedStyle(() => ({
    opacity: lift.value >= 1 ? 0 : 0.55 * (1 - lift.value) ** 1.4,
    transform: [{ translateY: -RISE * lift.value }],
  }));

  const copy = async () => {
    const worked = await Promise.resolve(onCopy(value)).then((v) => v !== false, () => false);
    if (haptics) play(worked ? 'confirm' : 'refuse');
    if (!worked) return;
    AccessibilityInfo.announceForAccessibility(copied);
    setDone(true);
    if (!still) {
      lift.value = 0;
      lift.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) });
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
  };

  return (
    <Press accessibilityLabel={label} hitSlop={children ? 0 : 12} onPress={copy} {...(children ? hover : null)} style={[styles.row, style]}>
      {children ? <Animated.View pointerEvents="none" style={[styles.bed, { backgroundColor: theme.well }, near]} /> : null}
      {children ? (
        <View style={styles.text}>
          {children}
          <Animated.View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, print]}>
            {children}
          </Animated.View>
        </View>
      ) : null}
      <Glyph name={done ? 'check' : 'copy'} size={size} color={ink} weight={size < 20 ? 2.3 : 2} />
    </Press>
  );
}

/** Points the print goes up. About the height of a line, so that it never reads as a second one. */
const RISE = 26;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bed: { position: 'absolute', left: -10, right: -10, top: 5, bottom: 5, borderRadius: 14, borderCurve: 'continuous' },
  text: { flex: 1 },
});
