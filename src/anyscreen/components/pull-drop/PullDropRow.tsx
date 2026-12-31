import { createContext, type ReactNode, type RefObject, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { clamp } from '../../foundation';

type Arrival = { arrivals: SharedValue<number>; count: RefObject<number>; waiting: RefObject<boolean> };

export const ArrivalContext = createContext<Arrival | null>(null);

/**
 * Put this around each row. A row that comes in while the ball is waiting stays closed until the ball has landed, and then
 * pushes in from the line above the list. Every other row is simply there.
 */
export function PullDropRow({ children }: { children: ReactNode }) {
  const arrival = useContext(ArrivalContext);
  const [nth] = useState(() => (arrival?.waiting.current ? arrival.count.current : -1));
  const height = useSharedValue(0);
  const nothing = useSharedValue(0);
  const arrivals = arrival?.arrivals ?? nothing;
  const slot = useAnimatedStyle(() => {
    const open = nth < 0 ? 1 : clamp(arrivals.value - nth, 0, 1);
    return { height: open === 1 ? 'auto' : height.value * open };
  });
  if (nth < 0) return children;
  return (
    <Animated.View style={[styles.slot, slot]}>
      <View
        onLayout={(e) => {
          height.value = e.nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Held by its lower end, so that it slides out from behind the line instead of being uncovered.
  slot: { overflow: 'hidden', justifyContent: 'flex-end' },
});
