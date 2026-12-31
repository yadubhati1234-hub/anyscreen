import { useEffect, useLayoutEffect, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { play, Press, Slab, spring, type, useTheme } from '../../foundation';
import { Glyph, type GlyphName } from '../action-button';

export type Face = {
  /** What it says. The first is what pressing will do, the others are what has been done. */
  label: string;
  icon?: GlyphName;
  /** Lies in a well instead of standing out. For what is done and needs no more attention. */
  quiet?: boolean;
  /** What a screen reader says, if the label alone isn't clear: "Following Mei Tanaka". */
  spoken?: string;
};

export type SwapButtonProps = {
  /** Its two faces, or more. Pressing goes to the next one. */
  faces: readonly Face[];
  /** Which face it shows. */
  value: number;
  onChange?: (value: number) => void;
  size?: 'large' | 'small';
  /** The side that stays where it is while the width changes. */
  anchor?: 'left' | 'right' | 'center';
  /** As wide as what it's in. The width then never changes. */
  wide?: boolean;
  disabled?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** The width gives a touch when it arrives, like something soft that has been let go. */
const WIDTH = spring(0.36, 0.74);
const TURN = spring(0.32, 0.9);

/** A button that says one thing before it is pressed and another after, and fits itself to the new words. */
export function SwapButton({ faces, value, onChange, size = 'large', anchor = 'left', wide = false, disabled = false, haptics = true, style }: SwapButtonProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const { height, radius, room, gap, mark, text } = SIZES[size];
  const at = Math.min(faces.length - 1, Math.max(0, value));
  const face = faces[at];

  const [widths, setWidths] = useState<Record<string, number>>({});
  const withIcon = (f: Face) => (f.icon ? mark + gap : 0);
  const known = widths[face.label];
  const target = known === undefined ? undefined : Math.ceil(known) + withIcon(face) + room * 2;

  const width = useSharedValue(0);
  const turn = useSharedValue(at);
  const quiet = useSharedValue(face.quiet ? 1 : 0);
  useLayoutEffect(() => {
    if (target === undefined) return;
    width.set(width.get() && !still ? withSpring(target, WIDTH) : target);
  }, [target, still, width]);
  useEffect(() => {
    turn.value = withSpring(at, TURN);
    quiet.value = withSpring(face.quiet ? 1 : 0, TURN);
  }, [at, face.quiet, turn, quiet]);

  const box = useAnimatedStyle(() => (wide || !width.value ? {} : { width: width.value }));
  const loud = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, quiet.value)) }));

  const colour = (f: Face) => (disabled ? theme.faint : f.quiet ? theme.ink : theme.onSlab);
  return (
    <View style={[styles.place, wide && styles.wide, style]}>
      <Press
        accessibilityLabel={face.spoken ?? face.label}
        accessibilityLiveRegion="polite"
        disabled={disabled}
        hitSlop={size === 'small' ? 6 : 0}
        onPress={() => {
          if (haptics) play('tick');
          onChange?.((at + 1) % faces.length);
        }}
        style={{ height, alignSelf: wide ? 'stretch' : ALIGN[anchor] }}
      >
        <Animated.View style={[styles.box, { height, borderRadius: radius, backgroundColor: theme.well }, box]}>
          {disabled ? null : (
            <Animated.View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius }, loud]}>
              <Slab radius={radius} />
            </Animated.View>
          )}
          <View style={[styles.row, { gap }]}>
            {face.icon ? <Glyph name={face.icon} size={mark} color={colour(face)} weight={2.4} /> : null}
            <View style={{ width: known, height }}>
              {faces.map((f, i) => (
                <Words
                  key={f.label}
                  label={f.label}
                  i={i}
                  turn={turn}
                  height={height}
                  font={text}
                  colour={colour(f)}
                  onWidth={(w) => setWidths((all) => (all[f.label] === w ? all : { ...all, [f.label]: w }))}
                />
              ))}
            </View>
          </View>
        </Animated.View>
      </Press>
    </View>
  );
}

type WordsProps = {
  label: string;
  i: number;
  turn: SharedValue<number>;
  height: number;
  font: (typeof SIZES)['large']['text'] | (typeof SIZES)['small']['text'];
  colour: string;
  onWidth: (width: number) => void;
};

/** The words of one face. They come up from below and leave through the top, and back the other way. */
function Words({ label, i, turn, height, font, colour, onWidth }: WordsProps) {
  const style = useAnimatedStyle(() => {
    const off = i - turn.value;
    const far = Math.min(1, Math.abs(off));
    return { opacity: Math.max(0, 1 - far * 1.6), transform: [{ translateY: Math.max(-1, Math.min(1, off)) * height * 0.5 }, { scale: 1 - 0.12 * far }] };
  });
  return (
    <Animated.View style={[styles.words, { height }, style]}>
      <Text maxFontSizeMultiplier={1.4} numberOfLines={1} onLayout={(e) => onWidth(e.nativeEvent.layout.width)} style={[font, styles.label, { color: colour }]}>
        {label}
      </Text>
    </Animated.View>
  );
}

const ALIGN = { left: 'flex-start', right: 'flex-end', center: 'center' } as const;

const SIZES = {
  large: { height: 58, radius: 20, room: 26, gap: 10, mark: 20, text: type.label },
  small: { height: 40, radius: 14, room: 15, gap: 7, mark: 16, text: type.smallLabel },
} as const;

const styles = StyleSheet.create({
  place: { pointerEvents: 'box-none' },
  wide: { alignSelf: 'stretch' },
  box: { borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  clip: { borderCurve: 'continuous', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  // Wider than any label, so that a long one is measured in full while a short one is showing.
  words: { position: 'absolute', left: 0, top: 0, width: 400, flexDirection: 'row', alignItems: 'center' },
  label: { includeFontPadding: false },
});
