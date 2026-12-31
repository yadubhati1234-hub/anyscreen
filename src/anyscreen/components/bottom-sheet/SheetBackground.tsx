import { createContext, type ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { mix, useTheme } from '../../foundation';

/** How far the page has stepped back: the open modal sheets inside it, added up. */
export const BackgroundContext = createContext<SharedValue<number> | null>(null);

type SheetBackgroundProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Optional. Wrap a page in it, and it steps back a little while a modal sheet opened from inside it is up. */
export function SheetBackground({ children, style }: SheetBackgroundProps) {
  const theme = useTheme();
  const depth = useSharedValue(0);
  const back = useStepBack(depth);
  return (
    <BackgroundContext.Provider value={depth}>
      <View style={[styles.behind, style]}>
        <Animated.View style={[styles.page, { backgroundColor: theme.ground }, back]}>{children}</Animated.View>
      </View>
    </BackgroundContext.Provider>
  );
}

/** Sheets that belong to the page use the same movement, so that they step back with it as one picture. */
export function useStepBack(depth: SharedValue<number>) {
  return useAnimatedStyle(() => {
    const t = Math.min(1, depth.value);
    return { borderTopLeftRadius: 22 * t, borderTopRightRadius: 22 * t, transform: [{ scale: mix(1, 0.94, t) }] };
  });
}

const styles = StyleSheet.create({
  behind: { flex: 1, backgroundColor: '#000000' },
  page: { flex: 1, overflow: 'hidden', borderCurve: 'continuous' },
});
