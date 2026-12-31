import { useEffect, useRef, useState } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { alpha, gradient, play, Press, spring, type, useHover, useTheme } from '../../foundation';

export type ReadMoreProps = {
  children: string;
  /** How many lines are to be seen before it is opened. */
  lines?: number;
  /** It needs a `fontSize` and a `lineHeight`. */
  textStyle?: TextStyle & { fontSize: number; lineHeight: number };
  /** What the text stands on. The page unless you say. */
  ground?: string;
  more?: string;
  less?: string;
  onOpenChange?: (open: boolean) => void;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

const BODY = { ...type.body, lineHeight: 26 };
const OPEN = spring(0.52, 0.92);

/** The first lines of a long text. The last of them runs out into "more", and opens where it stands. */
export function ReadMore({ children, lines = 4, textStyle = BODY, ground, more = 'more', less = 'Less', onOpenChange, haptics = true, style }: ReadMoreProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const page = ground ?? theme.ground;
  const line = textStyle.lineHeight;
  const [full, setFull] = useState(0);
  const [open, setOpen] = useState(false);
  // One line more than allowed isn't worth a press.
  const long = full > line * (lines + 1.5);
  const shut = line * lines;

  const height = useSharedValue(shut);
  const placed = useRef(false);
  useEffect(() => {
    if (!full) return;
    const to = open || !long ? full : shut;
    height.value = placed.current && !still ? withSpring(to, OPEN) : to;
    placed.current = true;
  }, [open, long, full, shut, still, height]);
  const window = useAnimatedStyle(() => ({ height: height.value }));
  // How far it is open, taken from its height: the end of the line fades in as the next one comes into sight.
  const veil = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, 1 - (height.value - shut) / line)) }));
  const foot = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (height.value - full + line) / line)) }));

  const { over, hover } = useHover();
  const said = useAnimatedStyle(() => ({ opacity: 1 - 0.35 * over.value }));

  const turn = () => {
    if (haptics) play('tick');
    setOpen(!open);
    onOpenChange?.(!open);
  };
  return (
    <View style={style}>
      <Pressable accessible={false} disabled={!long || open} onPress={turn} {...hover}>
        <Animated.View style={[styles.window, full ? window : { height: shut }]}>
          <Text onLayout={(e) => setFull(e.nativeEvent.layout.height)} style={[textStyle, styles.text, { color: textStyle.color ?? theme.ink }]}>{children}</Text>
          {long ? (
            <Animated.View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.end, { top: shut - line, height: line }, veil]}>
              <View style={[styles.fade, gradient(`linear-gradient(90deg, ${alpha(page, 0)} 0%, ${page} 100%)`)]} />
              <View style={{ backgroundColor: page }}>
                <Animated.Text style={[textStyle, styles.more, { color: theme.tint }, said]}>{more}</Animated.Text>
              </View>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Pressable>
      {long ? (
        <Animated.View pointerEvents={open ? 'auto' : 'none'} style={foot}>
          <Press accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={open ? less : more} onPress={turn} hitSlop={8} style={styles.less}>
            <Text style={[type.label, { color: theme.tint }]}>{less}</Text>
          </Press>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden' },
  // Out of the flow, so that it has its own height from the start.
  text: { position: 'absolute', left: 0, right: 0, top: 0 },
  end: { position: 'absolute', right: 0, flexDirection: 'row' },
  fade: { width: 72 },
  more: { fontWeight: '600', paddingLeft: 4 },
  less: { alignSelf: 'flex-start', paddingTop: 10, minHeight: 34 },
});
