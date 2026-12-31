import type { ReactNode } from 'react';
import { type ImageSourcePropType, type NativeScrollEvent, type NativeSyntheticEvent, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { gradient, Icon, Press, progress, shadows, type, useInsets, useTheme } from '../../foundation';

/** How much of the photo is seen below the phone's own bar. */
export const COVER = 176;
const BAR = 48;

/** Follows the scroll. Give `props` to the `ScrollView`. */
export function useCover() {
  const y = useSharedValue(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    y.value = e.nativeEvent.contentOffset.y;
  };
  return { y, props: { onScroll, scrollEventThrottle: 16 } };
}

type CoverProps = { source: ImageSourcePropType; title: string; scroll: { y: SharedValue<number> }; onBack?: () => void; children: ReactNode };

/** A photo behind the page. Pulled down it grows from its lower edge, and scrolled away it leaves a bar with the name. */
export function Cover({ source, title, scroll: { y }, onBack, children }: CoverProps) {
  const theme = useTheme();
  const insets = useInsets();
  const high = COVER + insets.top;
  // It goes up at half the speed of the page, so it lies clearly behind it.
  const photo = useAnimatedStyle(() => {
    const pulled = Math.max(0, -y.value);
    return { transform: [{ translateY: -Math.max(0, y.value) / 2 }, { scale: 1 + pulled / high }] };
  });
  // The name has gone under the bar by then: photo, half the portrait, and the line itself.
  const gone = high - insets.top - BAR + 104;
  const bar = useAnimatedStyle(() => ({ opacity: progress(y.value, high - insets.top - BAR - 24, high - insets.top - BAR) }));
  const name = useAnimatedStyle(() => {
    const here = progress(y.value, gone - 16, gone + 8);
    return { opacity: here, transform: [{ translateY: (1 - here) * 8 }] };
  });
  return (
    <View style={[styles.fill, { backgroundColor: theme.canvas }]}>
      <Animated.Image source={source} accessible={false} style={[styles.photo, { height: high }, photo]} />
      {children}
      <View pointerEvents="none" style={[styles.shade, { height: insets.top + 12 }, gradient('linear-gradient(180deg, rgba(0,0,0,0.28), rgba(0,0,0,0))')]} />
      <View pointerEvents="box-none" style={[styles.bar, { paddingTop: insets.top, height: insets.top + BAR }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.canvas, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.line }, bar]} />
        <Animated.Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.label, styles.title, { color: theme.ink }, name]}>{title}</Animated.Text>
        {onBack ? (
          <Press accessibilityLabel="Back" hitSlop={6} onPress={onBack} style={[styles.back, { backgroundColor: theme.raised, boxShadow: theme.dark ? undefined : shadows.card }]}>
            <Icon name="chevron-left" size={20} color={theme.ink} />
          </Press>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  photo: { position: 'absolute', left: 0, top: 0, width: '100%', resizeMode: 'cover', transformOrigin: 'top' },
  shade: { position: 'absolute', left: 0, right: 0, top: 0 },
  bar: { position: 'absolute', left: 0, right: 0, top: 0, justifyContent: 'center' },
  title: { textAlign: 'center', marginHorizontal: 64 },
  back: { position: 'absolute', left: 14, bottom: 5, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
