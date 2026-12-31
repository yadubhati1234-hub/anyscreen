import { type ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, cover, play, project, springs, useBack, useRoom, useTheme } from '../../foundation';

type StackProps = {
  /** The page behind. */
  children: ReactNode;
  /** The page in front. */
  over: ReactNode;
  /** Whether the one in front should be there. */
  open: boolean;
  /** Someone wants to go back. */
  onBack: () => void;
  /** The page in front is out of sight, and can be taken away. */
  onGone: () => void;
};

/**
 * Two pages, one over the other. The one in front follows a finger from the left edge back out.
 * If your app has a navigation library, use that instead and leave this file out.
 */
export function Stack({ children, over, open, onBack, onGone }: StackProps) {
  const theme = useTheme();
  const { width } = useRoom();
  /** How far the page in front still is from its place, in points. */
  const x = useSharedValue(width);
  const start = useSharedValue(0);
  const thrown = useSharedValue(0);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  const shown = !!over;

  useEffect(() => {
    if (!shown) {
      x.value = width;
      return;
    }
    const left = () => gone.current();
    x.value = withSpring(open ? 0 : width, { ...springs.sheet, velocity: thrown.value, ...(open ? null : { overshootClamping: true, energyThreshold: 1e-4 }) }, (finished) => {
      if (finished && !open) scheduleOnRN(left);
    });
    thrown.value = 0;
  }, [open, shown, width, x, thrown]);
  useBack(open, onBack);

  const pan = usePanGesture({
    activeOffsetX: 6,
    failOffsetY: [-16, 16],
    onActivate: () => {
      cancelAnimation(x);
      start.value = x.value;
    },
    onUpdate: (e) => {
      x.value = clamp(start.value + e.translationX, 0, width);
    },
    onDeactivate: (e) => {
      if (x.value + project(e.velocityX, 0.996) > width / 2) {
        thrown.value = e.velocityX;
        scheduleOnRN(onBack);
        scheduleOnRN(play, 'land');
      } else {
        x.value = withSpring(0, { ...springs.settle, velocity: e.velocityX });
      }
    },
  });

  // The page behind goes a quarter of the way, so it is clearly further off.
  const behind = useAnimatedStyle(() => ({
    // Fully covered it isn't drawn, or its text would show in the last half point at the edge.
    opacity: x.value < 0.5 ? 0 : 1,
    transform: [{ translateX: -0.25 * (width - Math.max(0, x.value)) }],
  }));
  const shade = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - Math.max(0, x.value) / width) }));
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, x.value) }] }));

  return (
    <View style={styles.fill}>
      <Animated.View aria-hidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'} style={[styles.fill, behind]}>
        {children}
      </Animated.View>
      {shown ? (
        <>
          {/* On its way out it no longer keeps a finger from the page behind. */}
          <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[cover, { backgroundColor: theme.scrim }, shade]} />
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={onBack}
            style={[StyleSheet.absoluteFill, styles.front, { backgroundColor: theme.ground }, front]}
          >
            {over}
            <GestureDetector gesture={pan}>
              <View style={styles.edge} />
            </GestureDetector>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  front: { boxShadow: '0px 0px 32px rgba(0,0,0,0.22)' },
  // Starts under the bar, so it doesn't lie over the back button.
  edge: { position: 'absolute', left: 0, top: 112, bottom: 0, width: 26 },
});
