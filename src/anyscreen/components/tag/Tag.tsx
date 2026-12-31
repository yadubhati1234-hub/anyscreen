import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, type IconName, spring, springs, type, useTheme } from '../../foundation';

export type TagProps = {
  /** What state something is in, in a word or two. */
  label: string;
  /** How far along it is, 0 to 1. The colour stands that high in it from the left, and the words change colour where it ends. */
  fill?: number;
  icon?: IconName;
  size?: 'large' | 'small';
  /** Only a line around it. For what has been called off or doesn't count. */
  hollow?: boolean;
  style?: StyleProp<ViewStyle>;
};

const WIDTH = spring(0.36, 0.84);

/** The state of something in a word, on a ground that fills up with colour as it gets closer to being done. */
export function Tag({ label, fill = 0, icon, size = 'small', hollow = false, style }: TagProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { height, room, gap, mark, font } = SIZES[size];
  const [solid, onSolid] = [theme.slab, theme.onSlab];

  const [content, setContent] = useState(0);
  const width = useSharedValue(0);
  const level = useSharedValue(fill);
  const ready = useRef(false);
  const target = content ? Math.ceil(content) + room * 2 : 0;
  useLayoutEffect(() => {
    if (!target) return;
    width.set(ready.current && !still ? withSpring(target, WIDTH) : target);
    ready.current = true;
  }, [target, still, width]);
  useEffect(() => {
    level.value = withSpring(fill, springs.settle);
  }, [fill, level]);

  /** New words rise into their place. */
  const come = useSharedValue(1);
  const before = useRef(label);
  useLayoutEffect(() => {
    if (before.current === label) return;
    before.current = label;
    come.set(0);
    come.set(withSpring(1, springs.snap));
  }, [label, come]);

  const box = useAnimatedStyle(() => ({ width: width.value, opacity: width.value ? 1 : 0 }));
  const clip = useAnimatedStyle(() => ({ width: width.value * Math.min(1, Math.max(0, level.value)) }));
  const rise = useAnimatedStyle(() => ({ opacity: Math.min(1, come.value * 1.5), transform: [{ translateY: (1 - come.value) * height * 0.45 }] }));

  const words = (color: string, measured = false) => (
    <Animated.View
      onLayout={measured ? (e) => setContent(e.nativeEvent.layout.width) : undefined}
      style={[styles.words, { height, left: room, gap }, rise]}
    >
      {icon ? <Icon name={icon} size={mark} color={color} weight={2.5} /> : null}
      <Text allowFontScaling={false} numberOfLines={1} style={[font, styles.label, { color }]}>
        {label}
      </Text>
    </Animated.View>
  );
  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[styles.tag, { height, borderRadius: height * 0.34, backgroundColor: hollow ? undefined : theme.press }, box, style]}
    >
      {hollow ? <View style={[StyleSheet.absoluteFill, styles.line, { borderRadius: height * 0.34, borderColor: theme.quiet }]} /> : null}
      {/* Wider than any label, so that a longer one is measured before there is room for it. */}
      <View style={styles.long}>{words(hollow ? theme.quiet : theme.ink, true)}</View>
      {hollow ? null : (
        <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.clip, { backgroundColor: solid }, clip]}>
          <View style={styles.long}>{words(onSolid)}</View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const SIZES = {
  large: { height: 38, room: 14, gap: 7, mark: 16, font: type.label },
  small: { height: 28, room: 10, gap: 5, mark: 13, font: { ...type.caption, fontWeight: '600' } },
} as const;

const styles = StyleSheet.create({
  tag: { overflow: 'hidden', alignSelf: 'flex-start' },
  line: { borderWidth: 1.5 },
  long: { position: 'absolute', left: 0, top: 0, width: 400, alignItems: 'flex-start' },
  words: { flexDirection: 'row', alignItems: 'center' },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  label: { includeFontPadding: false },
});
