import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, type SharedValue, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, project, rubber, springs, useRoom } from '../../foundation';

type PagesProps = {
  /** Which page is showing, in fractions while they move. The tab bar reads the same value. */
  position: SharedValue<number>;
  current: number;
  onChange: (page: number) => void;
  children: ReactNode[];
};

/** Pages side by side that a finger can pull across. All of them stay, so each keeps the place it was scrolled to. */
export function Pages({ position, current, onChange, children }: PagesProps) {
  const { width } = useRoom();
  const start = useSharedValue(0);
  const last = children.length - 1;
  const swipe = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onActivate: () => {
      cancelAnimation(position);
      start.value = position.value;
    },
    onUpdate: (e) => {
      position.value = rubber(start.value - e.translationX / width, 0, last, 0.2);
    },
    onDeactivate: (e) => {
      const heading = position.value - project(e.velocityX, 0.996) / width;
      // One page at a time, however hard the throw.
      const page = clamp(Math.round(heading), Math.max(0, Math.ceil(position.value) - 1), Math.min(last, Math.floor(position.value) + 1));
      position.value = withSpring(page, { ...springs.settle, velocity: -e.velocityX / width });
      scheduleOnRN(onChange, page);
    },
  });
  return (
    <GestureDetector gesture={swipe}>
      <View style={styles.fill}>
        {children.map((page, i) => (
          <Page key={i} index={i} hidden={i !== current} width={width} position={position}>
            {page}
          </Page>
        ))}
      </View>
    </GestureDetector>
  );
}

type PageProps = { index: number; hidden: boolean; width: number; position: SharedValue<number>; children: ReactNode };

function Page({ index, hidden, width, position, children }: PageProps) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: (index - position.value) * width }] }));
  return (
    <Animated.View
      aria-hidden={hidden}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[StyleSheet.absoluteFill, place]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, overflow: 'hidden' } });
