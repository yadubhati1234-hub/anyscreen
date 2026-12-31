import { memo, type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import { heardAs, ltr, type NotchesProps, readableOn, useNotches, useTheme } from '../../foundation';
import { Band } from './Band';
import { Cylinder } from './Cylinder';

export type RulerPickerProps = NotchesProps & {
  /** Read out by VoiceOver and TalkBack, for example "Weight". */
  label: string;
  unit?: string;
  /** Points between ticks. */
  spacing?: number;
  /** Of the ruler without the number above it. 168 unless you say, and at least 96. */
  height?: number;
  /** `band` is one flat colour with the scale on it. `cylinder` is a satin rod that turns away at its top and bottom. */
  look?: 'band' | 'cylinder';
  /** The band or the rod, as a hex value. The theme's colour unless you say. The scale on it turns black or white. */
  color?: string;
  /** The number above the ruler. Turn it off to set your own. */
  reading?: boolean;
  /** Your own surface behind the ticks, in place of `color`. Pass `null` for none. */
  background?: ReactNode;
  /** Ticks, their numbers and the needle, when `color` shouldn't decide. */
  tickColor?: string;
  style?: StyleProp<ViewStyle>;
};

/** A ruler that slides under a needle, for a number with a lot of steps. Give it the full width of the screen. */
export function RulerPicker({
  label,
  unit,
  spacing = 14,
  height = 168,
  look = 'band',
  color,
  reading = true,
  background,
  tickColor,
  style,
  majorEvery = 10,
  ...rest
}: RulerPickerProps) {
  const theme = useTheme();
  const { min, step = 1 } = rest;
  const { position, count, index, text, grab, drag, release, go, adjustable } = useNotches({ ...rest, majorEvery }, { give: 12 });
  const [width, setWidth] = useState(0);
  const moved = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onBegin: () => grab(),
    onActivate: (e) => {
      moved.value = e.translationX;
    },
    onUpdate: (e) => {
      drag((moved.value - e.translationX) / spacing);
      moved.value = e.translationX;
    },
    onDeactivate: (e) => release(e.canceled ? 0 : -e.velocityX / spacing),
    onFinalize: () => release(0),
  });

  /** Where the ruler begins, under the number. */
  const [top, setTop] = useState(0);
  const tap = useTapGesture({
    maxDistance: 8,
    onActivate: (e) => {
      if (e.y > top) go(position.value + (e.x - width / 2) / spacing);
    },
  });
  const hands = useExclusiveGestures(pan, tap);

  const scale = { position, count, index, width, spacing, height: Math.max(96, height), majorEvery, min, step };
  const ground = color ?? theme.raised;
  const marks = tickColor ?? (color && background === undefined ? readableOn(color) : theme.ink);
  // The needle is the one thing in the colour of the theme.
  const needle = tickColor ?? (color ? marks : theme.slab);

  return (
    <GestureDetector gesture={hands}>
      <View
        {...adjustable}
        accessibilityLabel={label}
        {...heardAs({ text: unit ? `${text} ${unit}` : text })}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.root, style]}
      >
        {reading ? <Reading text={text} unit={unit} color={theme.ink} width={width} /> : null}
        <View onLayout={(e) => setTop(e.nativeEvent.layout.y)} style={[ltr, styles.ruler, reading && styles.below]}>
          {look === 'cylinder' ? (
            <Cylinder {...scale} color={ground} marks={marks} needle={needle} background={background} />
          ) : (
            <Band {...scale} marks={marks} needle={needle} background={background === undefined ? ground : background} />
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

/** Every character sits in a fixed cell, so the number never shifts as it changes. */
const Reading = memo(function Reading(p: { text: string; unit?: string; color: string; width: number }) {
  const cells = [...p.text];
  const units = cells.reduce((sum, c) => sum + (/\d/.test(c) ? 0.6 : 0.28), 0);
  const size = Math.min(150, (p.width - 112) / units);
  // Android refuses letters of no size, and before the first layout there is no width.
  if (size <= 0) return <View style={styles.reading} />;
  return (
    <View style={[styles.reading, ltr]}>
      {cells.map((c, i) => (
        <Text
          key={cells.length - i}
          allowFontScaling={false}
          style={{
            width: size * (/\d/.test(c) ? 0.6 : 0.28),
            fontSize: size,
            lineHeight: size * 1.12,
            fontWeight: '500',
            textAlign: 'center',
            color: p.color,
          }}
        >
          {c}
        </Text>
      ))}
      {p.unit ? (
        <Text
          maxFontSizeMultiplier={1.3}
          style={[styles.unit, { color: p.color, left: p.width / 2 + (size * units) / 2 + 8, bottom: size * 0.2 }]}
        >
          {p.unit}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { width: '100%', userSelect: 'none' },
  // As tall as the largest reading, so the ruler stays put when the number gets longer and shrinks.
  reading: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', minHeight: 168 },
  ruler: { cursor: 'pointer' },
  below: { marginTop: 16 },
  unit: { position: 'absolute', fontSize: 22, fontWeight: '500' },
});
