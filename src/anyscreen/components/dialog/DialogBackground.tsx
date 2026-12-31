import { createContext, type ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useTheme } from '../../foundation';

/** How far the page has sunk, 0 to 1. The dialog inside it writes to this. */
export const DepthContext = createContext<SharedValue<number> | null>(null);

/** Optional. Wrap a page in it, and it sinks away from the finger while a dialog opened from inside it is up. */
export function DialogBackground({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const depth = useSharedValue(0);
  const sunk = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.035 * depth.value }] }));
  return (
    <DepthContext.Provider value={depth}>
      <View style={[styles.fill, { backgroundColor: theme.ground }, style]}>
        <Animated.View style={[styles.fill, sunk]}>{children}</Animated.View>
      </View>
    </DepthContext.Provider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
