import { type Ref, useImperativeHandle } from 'react';
import { type ScrollViewInstance, type ScrollViewProps, StyleSheet } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, { scrollTo, useAnimatedReaction, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';

import { useReach, useSheet } from './SheetContext';

export type SheetScrollViewProps = Omit<ScrollViewProps, 'horizontal' | 'ref'> & { ref?: Ref<ScrollViewInstance> };

/**
 * The scroll view to put inside a `BottomSheet`. Scrolling it and dragging the sheet are one movement.
 *
 * It stays a native scroll view with the system's own momentum. A touch reaches it and the sheet's pan at the same
 * time, in an order that neither iOS nor Android promises. So both only note what they heard, and once per frame,
 * when both have, the list is put where it belongs if the sheet has just moved, and is left alone if it hasn't.
 *
 * iOS would bounce the list at its top while the sheet moves: that is taken back in the same frame, before it is drawn.
 * Android doesn't bounce, but it measures the finger against the list, which is travelling with the sheet, so the
 * list would creep. The same correction covers both.
 */
export function SheetScrollView({ children, style, contentContainerStyle, onLayout, onContentSizeChange, ref, ...rest }: SheetScrollViewProps) {
  const { pan, list, foot } = useSheet();
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(scroller);
  const reach = useReach(list, { onLayout, onContentSizeChange });
  useImperativeHandle(ref, () => scroller.current!);

  const native = useNativeGesture({
    simultaneousWith: pan,
    disallowInterruption: true,
    shouldCancelWhenOutside: false,
    onTouchesDown: () => {
      list.touched.value = true;
    },
  });

  useAnimatedReaction(
    () => [offset.value, list.at.value, list.led.value],
    ([now, at, led]) => {
      if (led === 0) list.at.value = Math.max(0, now);
      const belongs = led === 0 ? Math.max(0, now) : at;
      if (Math.abs(now - belongs) > 0.5) scrollTo(scroller, 0, belongs, false);
    },
  );

  return (
    <GestureDetector gesture={native}>
      <Animated.ScrollView
        alwaysBounceVertical={false}
        overScrollMode="never"
        {...rest}
        {...reach}
        ref={scroller}
        scrollEventThrottle={1}
        style={[styles.scroll, { marginBottom: -foot }, style]}
        contentContainerStyle={[{ paddingBottom: foot }, contentContainerStyle]}
      >
        {children}
      </Animated.ScrollView>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ scroll: { flexGrow: 1, flexShrink: 1 } });
