import { type ReactNode, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useTheme } from '../../foundation';

/** Lights up what the search was looking for, for as long as it takes to find it on the page. */
export function Found({ on, children }: { on: boolean; children: ReactNode }) {
  const theme = useTheme();
  const lit = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    if (!on) return;
    lit.value = 1;
    lit.value = withDelay(1300, withTiming(0, { duration: 500 }));
  }, [on, lit]);
  const light = useAnimatedStyle(() => ({ opacity: lit.value }));
  return (
    <View>
      <Animated.View pointerEvents="none" style={[styles.light, { backgroundColor: theme.press }, light]} />
      {children}
    </View>
  );
}

// As far outside the text as the highlight of a `SettingsList`.
const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, bottom: 0, left: -14, right: -14, borderRadius: 14, borderCurve: 'continuous' },
});
