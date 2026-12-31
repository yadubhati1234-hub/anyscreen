import { useEffect, useId } from 'react';
import { Image as Loader, type ImageSourcePropType, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Image, Path } from 'react-native-svg';

import { between, clamp, useKinds, useTheme } from '../../foundation';
import { initialsOf, moon, stepOf } from './faces';

/** What is cut out: a disc of radius `r`, `x, y` from the middle. */
export type Bite = { x: number; y: number; r: number };

type DiscProps = {
  name: string;
  source?: ImageSourcePropType;
  size: number;
  bite: SharedValue<Bite>;
  /** For a second copy of a photo that is already on the screen. It must not come in again. */
  copy?: boolean;
};

/** A photo or two letters in a round shape, with a real hole where something else stands in front of it. */
export function Disc({ name, source, size, bite, copy = false }: DiscProps) {
  const theme = useTheme();
  const kinds = useKinds(TINTS);
  const id = `moon${useId().replaceAll(/\W/g, '')}`;
  const r = size / 2;
  const tint = between(theme.dark ? theme.press : '#ffffff', kinds[stepOf(name, TINTS)].fill, theme.dark ? 0.36 : 0.3);

  const key = JSON.stringify(source);
  const there = useSharedValue(source && copy ? 1 : 0);
  useEffect(() => () => {
    // Another photo comes in over the letters again.
    if (!copy) there.value = 0;
  }, [key, copy, there]);

  const shape = useAnimatedProps(() => ({ d: moon(r, r, bite.value.x, bite.value.y, bite.value.r) }));
  const photo = useAnimatedProps(() => ({ opacity: there.value }));
  // Letters under a photo would show as a fringe round its edge.
  const letters = useAnimatedStyle(() => {
    // They stand in the middle of what can be seen, and come back to the middle as the disc is uncovered.
    const { x, y, r: cut } = bite.value;
    const apart = Math.hypot(x, y) || 1;
    const covered = clamp(r + cut - apart, 0, size * 0.4) * 0.4;
    return { opacity: 1 - there.value, transform: [{ translateX: (-x / apart) * covered }, { translateY: (-y / apart) * covered }] };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <ClipPath id={id}>
            <MovingPath animatedProps={shape} />
          </ClipPath>
        </Defs>
        {/* Also what makes a phone draw the photo again when its outline has changed. */}
        {source && copy ? null : <MovingPath animatedProps={shape} fill={tint} />}
        {source ? (
          <MovingImage
            key={key}
            href={source}
            width={size}
            height={size}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${id})`}
            animatedProps={photo}
          />
        ) : null}
      </Svg>
      {/* The drawing doesn't say when its photo is there, at least not in a browser. This one does. */}
      {source && !copy ? (
        <Loader
          key={`${key} loads`}
          source={source}
          style={styles.loader}
          onLoad={() => {
            there.value = withTiming(1, { duration: 220 });
          }}
        />
      ) : null}
      <Animated.Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[styles.letters, { fontSize: size * 0.34, lineHeight: size, letterSpacing: -size * 0.008, color: theme.ink }, letters]}
      >
        {initialsOf(name)}
      </Animated.Text>
    </View>
  );
}

const MovingPath = Animated.createAnimatedComponent(Path);
const MovingImage = Animated.createAnimatedComponent(Image);

/** How many tints there are for people without a photo. They are pale, so that the letters can be read on each of them. */
const TINTS = 6;

const styles = StyleSheet.create({
  loader: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  letters: { ...StyleSheet.absoluteFill, textAlign: 'center', fontWeight: '600', includeFontPadding: false },
});
