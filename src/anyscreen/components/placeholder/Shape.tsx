import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { alpha, gradient, mix, useTheme } from '../../foundation';
import { light } from './light';

type ShapeProps = {
  /** Where it is on the screen. Nothing shines until that is known. */
  at?: { x: number; y: number };
  style: ViewStyle;
};

/**
 * A shape in the page that waits for something. It is a window: behind every one of them the same light goes by, as large as
 * the screen, so a line at the top and a photo at the bottom are lit by one thing.
 */
export function Shape({ at, style }: ShapeProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // On a white page the light brings the shapes up to `well`, on a black one it lifts them off it.
  const [dim, lit] = theme.dark ? [theme.well, theme.press] : [theme.press, theme.well];
  const wide = width * WIDE;
  const x = at?.x ?? 0;
  // Leaning, it reaches further to both sides than it is wide.
  const lean = height * Math.tan((LEAN * Math.PI) / 180);
  const pass = useAnimatedStyle(() => ({ transform: [{ translateX: mix(-wide - lean / 2, width + lean / 2, light.value) - x }] }));
  return (
    <View style={[styles.shape, { backgroundColor: dim }, style]}>
      {at && !still ? (
        <Animated.View style={[styles.light, { top: -at.y - height * 0.1, width: wide, height: height * 1.2 }, pass]}>
          <View style={[StyleSheet.absoluteFill, softly(lit), { transform: [{ rotate: `${LEAN}deg` }] }]} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** The light is wider than the screen, so there is no band to be seen, only a page that gets lighter and darker. */
const WIDE = 1.25;
const LEAN = 14;
/** Steps of a bell curve. With only two stops, the eye finds the edges. */
const BELL = [[0, 0], [12, 0.06], [25, 0.3], [38, 0.76], [50, 1], [62, 0.76], [75, 0.3], [88, 0.06], [100, 0]];
const softly = (lit: string) => gradient(`linear-gradient(90deg, ${BELL.map(([at, a]) => `${alpha(lit, a)} ${at}%`).join(', ')})`);

const styles = StyleSheet.create({
  shape: { position: 'absolute', overflow: 'hidden' },
  light: { position: 'absolute', left: 0 },
});
