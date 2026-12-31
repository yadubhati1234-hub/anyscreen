import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { I18nManager, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { progress, useInsets, useRoom, useTheme } from '../../foundation';
import { fit, titleAt } from './path';
import type { HeaderLink } from './useHeader';

export type HeaderProps = {
  /** One line. A long one is set smaller, and cut off only if that isn't enough. */
  title: string;
  /** `false` for a page inside another one: the title is in the bar from the start. */
  large?: boolean;
  /** In the bar, before the title: the way back. */
  left?: ReactNode;
  /** In the bar, at the other end: one or two icons, or a word. */
  right?: ReactNode;
  /** Under the title, and under the bar once the title is in it: a search field, a segmented control. */
  footer?: ReactNode;
  /** The large title, in points. */
  size?: number;
  /** What `useHeader` gave you. */
  link: HeaderLink;
  style?: StyleProp<ViewStyle>;
};

/** A page title that is carried up into the bar by the scroll, as one piece of type. */
export function Header({ title, large = true, left, right, footer, size = 40, link, style }: HeaderProps) {
  const theme = useTheme();
  const insets = useInsets();
  const { width, fontScale } = useRoom(true);
  const { y, pulled } = link;
  const [words, setWords] = useState(0);
  const [under, setUnder] = useState(footer ? -1 : 0);
  const [before, setBefore] = useState(left ? -1 : 0);

  const line = Math.round(size * 1.2 * Math.min(fontScale, GROW));
  const shut = insets.top + BAR + Math.max(0, footer ? under : 0);
  // The title is level with the bar at the very moment the footer reaches it.
  const travel = large ? BAR / 2 + line / 2 : 0;
  const ready = !footer || under >= 0;
  const open = shut + travel + (footer ? 0 : AFTER);
  // A footer that goes down with the title leaves the bar's own edge free.
  const edge = travel ? insets.top + BAR : shut;
  // Told only when a number has changed, so `setHeights` can be a plain `useState` setter.
  const tell = useRef(link.setHeights);
  useLayoutEffect(() => {
    tell.current = link.setHeights;
  });
  useLayoutEffect(() => {
    if (ready) tell.current({ open, shut, travel, edge });
  }, [ready, open, shut, travel, edge]);

  const room = width - 2 * SIDE;
  const fitted = fit(words, room);
  const path = { travel, small: IN_BAR / size / fitted, aside: left ? Math.max(0, before) + NEXT - SIDE : 0 };
  const way = I18nManager.isRTL ? -1 : 1;

  const titled = useAnimatedStyle(() => {
    const { up, across, scale } = titleAt(y.value - pulled.value, path);
    return { transform: [{ translateX: across * way }, { translateY: up }, { scale: scale * fitted }] };
  });
  const carried = useAnimatedStyle(() => ({ transform: [{ translateY: travel ? Math.max(0, travel - y.value + pulled.value) : 0 }] }));
  // Nothing is under the bar until the first line of the content has gone up as far as its edge.
  const first = travel + (footer ? 0 : AFTER);
  const lined = useAnimatedStyle(() => ({ opacity: progress(y.value, first, first + 8) }));

  return (
    <View pointerEvents="box-none" style={[styles.root, { height: shut + travel }, style]}>
      <View style={[styles.back, { height: insets.top + BAR, backgroundColor: theme.ground }]} />
      <Animated.View pointerEvents="box-none" style={[styles.footer, { top: insets.top + BAR }, carried]}>
        <View onLayout={(e) => setUnder(e.nativeEvent.layout.height)} style={{ backgroundColor: theme.ground, paddingLeft: insets.left, paddingRight: insets.right }}>
          {footer}
        </View>
        <Animated.View pointerEvents="none" style={[styles.hairline, { backgroundColor: theme.line }, lined]} />
      </Animated.View>

      <View pointerEvents="box-none" style={[styles.bar, { top: insets.top, left: insets.left, right: insets.right }]}>
        <View pointerEvents="box-none" onLayout={(e) => setBefore(e.nativeEvent.layout.width)} style={styles.slot}>
          <View style={styles.icons}>{left}</View>
        </View>
        <View pointerEvents="box-none" style={styles.slot}>
          <View style={styles.icons}>{right}</View>
        </View>
      </View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.title,
          { top: insets.top + BAR / 2 + travel - line / 2, height: line, width: room / 0.62, start: SIDE + (I18nManager.isRTL ? insets.right : insets.left) },
          words && (!left || before >= 0) ? null : styles.unseen,
          titled,
        ]}
      >
        <Animated.Text
          accessibilityRole="header"
          numberOfLines={1}
          maxFontSizeMultiplier={GROW}
          onLayout={(e) => setWords(e.nativeEvent.layout.width)}
          style={[styles.words, { color: theme.ink, fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: size * -0.024 }]}
        >
          {title}
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

/** The bar, without the phone's own above it. */
const BAR = 52;
const SIDE = 24;
/** From a button in the bar to the title beside it. */
const NEXT = -4;
/** Between the large title and the content. */
const AFTER = 10;
const IN_BAR = 17;
const GROW = 1.4;

const styles = StyleSheet.create({
  // Before the list in the tree, so that it is read first, and above it on the screen.
  root: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 },
  back: { position: 'absolute', top: 0, left: 0, right: 0 },
  footer: { position: 'absolute', left: 0, right: 0 },
  hairline: { height: StyleSheet.hairlineWidth, marginBottom: -StyleSheet.hairlineWidth },
  bar: { position: 'absolute', left: 0, right: 0, height: BAR, flexDirection: 'row', justifyContent: 'space-between' },
  slot: { justifyContent: 'center', paddingHorizontal: 14 },
  icons: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { position: 'absolute', alignItems: 'flex-start', transformOrigin: I18nManager.isRTL ? 'right' : 'left' },
  words: { fontWeight: '700', includeFontPadding: false },
  unseen: { opacity: 0 },
});
