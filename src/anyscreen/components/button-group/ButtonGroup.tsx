import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Icon, type IconName, isDark, mouse, play, springs, type, useTheme } from '../../foundation';

export type GroupItem = {
  value: string;
  /** Shown if there is no icon, and always read out. */
  label: string;
  /** One of our icons by name, or your own drawing. */
  icon?: IconName | ((mark: { size: number; color: string }) => ReactNode);
  disabled?: boolean;
};

export type ButtonGroupProps = {
  items: readonly GroupItem[];
  /** What is on: one value, several with `multiple`, or left out if every press just does something. */
  selected?: string | readonly string[] | null;
  /** Several can be on at once. */
  multiple?: boolean;
  /** Runs with what was pressed. */
  onPress?: (value: string) => void;
  /** Runs with everything that is on after the press. With `multiple` that is a list. */
  onChange?: (selected: string[]) => void;
  /** Names the group for screen readers: "Alignment". */
  label: string;
  height?: number;
  /** Every part as wide as the next, together as wide as what they're in. Otherwise each fits its content. */
  even?: boolean;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A few buttons that belong together, in one piece. Neighbours that are both on run into each other. */
export function ButtonGroup({ items, selected, multiple = false, onPress, onChange, label, height = 48, even = false, haptics = true, style }: ButtonGroupProps) {
  const theme = useTheme();
  const on = new Set(selected == null ? [] : typeof selected === 'string' ? [selected] : selected);
  const radius = Math.round(height * 0.34);
  const toggles = selected !== undefined;

  const [places, setPlaces] = useState<{ x: number; width: number }[]>([]);
  const held = useSharedValue(0);
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const seen = useRef(false);
  const hold = (i: number, much = 1) => {
    const place = places[i];
    if (!place) return;
    // While it still shows it glides over, otherwise it is simply there.
    const near = seen.current && held.get() > 0.05;
    x.value = near ? withSpring(place.x, springs.snap) : place.x;
    width.value = near ? withSpring(place.width, springs.snap) : place.width;
    held.value = withTiming(much, { duration: 80 });
    seen.current = true;
  };
  const press = useAnimatedStyle(() => ({ opacity: held.value, transform: [{ translateX: x.value }], width: width.value }));

  const choose = (value: string) => {
    if (haptics) play('tick');
    onPress?.(value);
    if (!toggles) return;
    if (!multiple) return onChange?.([value]);
    onChange?.(items.map((i) => i.value).filter((v) => (v === value ? !on.has(v) : on.has(v))));
  };

  const hidden = theme.dark && isDark(theme.gloss);
  const [solid, onSolid] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole={toggles && !multiple ? 'radiogroup' : 'toolbar'}
      style={[styles.group, { height, borderRadius: radius, backgroundColor: theme.well }, even ? styles.even : null, style]}
    >
      <Animated.View pointerEvents="none" style={[styles.press, { borderRadius: radius, backgroundColor: theme.press }, press]} />
      {items.map((item, i) => {
        const lit = on.has(item.value);
        const before = i > 0 && on.has(items[i - 1].value);
        const after = i < items.length - 1 && on.has(items[i + 1].value);
        const colour = item.disabled ? theme.faint : lit ? onSolid : theme.ink;
        return (
          <Pressable
            key={item.value}
            accessibilityLabel={item.label}
            accessibilityRole={toggles ? (multiple ? 'checkbox' : 'radio') : 'button'}
            aria-checked={toggles ? lit : undefined}
            accessibilityState={{ checked: toggles ? lit : undefined, disabled: !!item.disabled }}
            disabled={item.disabled}
            hitSlop={{ top: Math.max(0, (44 - height) / 2), bottom: Math.max(0, (44 - height) / 2) }}
            onLayout={(e) => {
              const place = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width };
              setPlaces((all) => Object.assign([...all], { [i]: place }));
            }}
            onPressIn={() => hold(i)}
            onPressOut={() => (held.value = withTiming(mouse ? NEAR : 0, { duration: 260 }))}
            onHoverIn={mouse ? () => hold(i, NEAR) : undefined}
            onHoverOut={mouse ? () => (held.value = withTiming(0, { duration: 160 })) : undefined}
            onPress={() => choose(item.value)}
            style={[styles.part, { minWidth: height, paddingHorizontal: item.icon ? 0 : height * 0.34 }, even ? styles.share : null]}
          >
            {i > 0 ? <Line shown={!lit && !before} colour={theme.line} height={height} /> : null}
            <Fill lit={lit} before={before} after={after} radius={radius} colour={solid} />
            <View style={styles.face}>
              {typeof item.icon === 'function' ? (
                item.icon({ size: height * 0.44, color: colour })
              ) : item.icon ? (
                <Icon name={item.icon} size={height * 0.44} color={colour} />
              ) : (
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[type.smallLabel, styles.label, { color: colour }]}>
                  {item.label}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function Line({ shown, colour, height }: { shown: boolean; colour: string; height: number }) {
  return <View style={[styles.line, { top: height * 0.28, bottom: height * 0.28, backgroundColor: colour, opacity: shown ? 1 : 0 }]} />;
}

type FillProps = { lit: boolean; before: boolean; after: boolean; radius: number; colour: string };

/** The colour behind one part. Towards a neighbour that is on as well, its corners fill up and the gap closes. */
function Fill({ lit, before, after, radius, colour }: FillProps) {
  const shown = useSharedValue(lit ? 1 : 0);
  const left = useSharedValue(before ? 1 : 0);
  const right = useSharedValue(after ? 1 : 0);
  useEffect(() => {
    shown.value = withSpring(lit ? 1 : 0, springs.snap);
  }, [lit, shown]);
  useEffect(() => {
    left.value = withSpring(before ? 1 : 0, springs.snap);
    right.value = withSpring(after ? 1 : 0, springs.snap);
  }, [before, after, left, right]);
  const style = useAnimatedStyle(() => {
    const l = Math.max(0, (radius - INSET) * (1 - left.value));
    const r = Math.max(0, (radius - INSET) * (1 - right.value));
    return {
      opacity: Math.min(1, Math.max(0, shown.value * 1.4)),
      left: INSET * (1 - left.value) - 0.5 * left.value,
      right: INSET * (1 - right.value) - 0.5 * right.value,
      borderTopLeftRadius: l,
      borderBottomLeftRadius: l,
      borderTopRightRadius: r,
      borderBottomRightRadius: r,
      transform: [{ scale: 0.8 + 0.2 * Math.min(1, shown.value) }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: colour }, style]} />;
}

/** How much of the light under a finger there is under a mouse. */
const NEAR = 0.6;
const INSET = 4;

const styles = StyleSheet.create({
  group: { flexDirection: 'row', alignSelf: 'flex-start', borderCurve: 'continuous', userSelect: 'none' },
  even: { alignSelf: 'stretch' },
  share: { flex: 1 },
  press: { position: 'absolute', left: 0, top: 0, bottom: 0, borderCurve: 'continuous' },
  part: { alignItems: 'center', justifyContent: 'center' },
  fill: { position: 'absolute', top: INSET, bottom: INSET, borderCurve: 'continuous' },
  face: { alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', left: -StyleSheet.hairlineWidth / 2, width: 1 },
  label: { includeFontPadding: false },
});
