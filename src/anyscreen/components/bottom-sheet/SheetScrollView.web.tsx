import { useImperativeHandle, useRef } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, scrollTo, useAnimatedReaction, useAnimatedRef, useSharedValue, withDecay } from 'react-native-reanimated';

import { useReach, useSheet } from './SheetContext';
import type { SheetScrollViewProps } from './SheetScrollView';

/**
 * The same list for a browser, where the two can't share a touch: as soon as a browser scrolls, it takes the touch
 * away from everything else. So here the sheet's pan moves the list as well, and the momentum is imitated. A mouse
 * wheel scrolls it the ordinary way. A phone uses none of this, see SheetScrollView.tsx.
 */
export function SheetScrollView({ children, style, contentContainerStyle, onLayout, onContentSizeChange, ref, ...rest }: SheetScrollViewProps) {
  const { list, foot } = useSheet();
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const reach = useReach(list, { onLayout, onContentSizeChange });
  const shown = useSharedValue(0);
  const wheel = useRef(false);
  useImperativeHandle(ref, () => scroller.current!);

  useAnimatedReaction(
    () => list.at.value,
    (at) => {
      if (Math.abs(at - shown.value) > 0.25) scrollTo(scroller, 0, at, false);
    },
  );
  useAnimatedReaction(
    () => list.thrown.value,
    (velocity) => {
      if (velocity === 0) return;
      list.thrown.value = 0;
      list.at.value = withDecay({ velocity: -velocity, clamp: [0, list.reach.value] });
    },
  );

  return (
    <Animated.ScrollView
      {...rest}
      {...reach}
      ref={scroller}
      scrollEventThrottle={1}
      onPointerDown={() => {
        wheel.current = false;
        cancelAnimation(list.at);
        // It may have been scrolled from outside since, as a calendar does while a range is drawn in it.
        list.at.value = shown.value;
        list.touched.value = true;
      }}
      onScroll={(e) => {
        shown.value = e.nativeEvent.contentOffset.y;
        if (wheel.current) list.at.value = shown.value;
        rest.onScroll?.(e);
      }}
      {...{
        onWheel: () => {
          wheel.current = true;
          cancelAnimation(list.at);
        },
      }}
      style={[styles.scroll, { marginBottom: -foot }, style]}
      contentContainerStyle={[{ paddingBottom: foot }, contentContainerStyle]}
    >
      {children}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, flexShrink: 1, touchAction: 'none' } as ViewStyle,
});
