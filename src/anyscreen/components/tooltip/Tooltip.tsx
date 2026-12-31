import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { type HostInstance, type PointerEvent, Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { type Box, mouse, Overlay, play, shadows, spring, type, useBack, useInsets, useMeasure, useRefold, useRoom, useTheme } from '../../foundation';
import { ARROW, placeOf, type Side, timeToRead } from './place';

export type TooltipProps = {
  /** What the thing is or does, in one or two short sentences. */
  text: string;
  /** A bold line above it. */
  title?: string;
  /** Where it goes if there is room. */
  side?: Side;
  /** What brings it up. `hold` leaves a tap to the thing itself. With `none` only `open` does. */
  on?: 'press' | 'hold' | 'none';
  /** Set it yourself, for example to point at something new once. */
  open?: boolean;
  onClose?: () => void;
  /** Milliseconds it stays. As long as it takes to read unless you say, and 0 keeps it until it is dismissed. */
  stay?: number;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const POP = spring(0.34, 0.72);
const WIDEST = 270;

/** A few words about a thing, on a bubble that grows out of the tip of its own arrow. */
export function Tooltip({ text, title, side = 'top', on = 'press', open, onClose, stay, haptics = true, style, children }: TooltipProps) {
  const measure = useMeasure();
  const thing = useRef<HostInstance>(null);
  const [shown, setShown] = useState(false);
  const [target, setTarget] = useState<Box | null>(null);
  /** A mouse rests on it. Then it stays until the mouse leaves. */
  const [pointed, setPointed] = useState(false);
  const want = open ?? (shown || pointed);

  useEffect(() => {
    if (!want) return;
    measure(thing, setTarget);
  }, [want, measure]);
  const close = useCallback(() => {
    setShown(false);
    onClose?.();
  }, [onClose]);
  const time = pointed ? 0 : (stay ?? timeToRead(`${title ?? ''} ${text}`));
  useEffect(() => {
    if (!want || !time) return;
    const id = setTimeout(close, time);
    return () => clearTimeout(id);
  }, [want, time, close]);
  useBack(want, close);
  // Folded or turned, the thing has another place.
  useRefold(want, () => measure(thing, setTarget));

  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);
  const point = (to: boolean) => (e: PointerEvent) => {
    if (e.nativeEvent.pointerType !== 'mouse') return;
    clearTimeout(rest.current);
    // Not for a mouse that only passes by.
    if (to) rest.current = setTimeout(() => setPointed(true), 140);
    else setPointed(false);
  };
  const hover = mouse && on !== 'none' ? { onPointerEnter: point(true), onPointerLeave: point(false) } : null;

  const bring = () => {
    if (pointed) return;
    if (haptics) play('tick');
    setShown(!shown);
  };
  const inside = (
    <View ref={thing} collapsable={false}>
      {children}
    </View>
  );
  return (
    <>
      {on === 'none' ? (
        <View style={[styles.thing, style]}>{inside}</View>
      ) : (
        <Pressable accessibilityHint={title ? `${title}. ${text}` : text} onPress={on === 'press' ? bring : undefined} onLongPress={on === 'hold' ? bring : undefined} delayLongPress={280} {...hover} style={[styles.thing, style]}>
          {inside}
        </Pressable>
      )}
      {target ? (
        <Overlay>
          {want && !pointed ? <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} /> : null}
          <Bubble key={`${target.x} ${target.y}`} target={target} text={text} title={title} side={side} open={want} onGone={() => setTarget(null)} />
        </Overlay>
      ) : null}
    </>
  );
}

type BubbleProps = { target: Box; text: string; title?: string; side: Side; open: boolean; onGone: () => void };

function Bubble({ target, text, title, side: wish, open, onGone }: BubbleProps) {
  const theme = useTheme();
  const insets = useInsets();
  const { width, height } = useRoom(true);
  const [solid, onSolid] = [theme.ink, theme.ground];
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const at = size ? placeOf(target, size, { x: insets.left, y: insets.top, width, height: height - insets.top - insets.bottom }, wish) : null;

  const seen = useSharedValue(0);
  const ready = !!at;
  useEffect(() => {
    if (!ready) return;
    if (open) seen.value = withSpring(1, POP);
    else seen.value = withTiming(0, { duration: 130 }, (over) => {
      if (over) scheduleOnRN(onGone);
    });
    // `onGone` only matters at the moment it goes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, open, seen]);
  const up = at?.side === 'top';
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value * 2.5), transform: [{ scale: Math.max(0.01, 0.3 + 0.7 * seen.value) }] }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((s) => (s && s.width === w && s.height === h ? s : { width: w, height: h }));
      }}
      style={[styles.bubble, { backgroundColor: solid, left: at?.x ?? 0, top: at?.y ?? 0, maxWidth: Math.min(WIDEST, width - 24), transformOrigin: at && size ? [at.arrow, up ? size.height + ARROW : -ARROW, 0] : undefined }, style]}
    >
      {title ? <Text style={[type.smallLabel, { color: onSolid }]}>{title}</Text> : null}
      <Text style={[type.small, { color: onSolid }]}>{text}</Text>
      {at ? (
        <View style={[styles.arrow, { left: at.arrow - ARROW * 1.25 }, up ? { bottom: -ARROW + 0.5 } : { top: -ARROW + 0.5, transform: [{ rotate: '180deg' }] }]}>
          <Svg width={ARROW * 2.5} height={ARROW} viewBox="0 0 20 8">
            <Path d="M0 0C4 0 6 2 8 5.6Q10 9 12 5.6C14 2 16 0 20 0Z" fill={solid} />
          </Svg>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  thing: { alignSelf: 'flex-start' },
  bubble: { position: 'absolute', paddingHorizontal: 15, paddingVertical: 11, borderRadius: 14, borderCurve: 'continuous', gap: 1, boxShadow: shadows.lifted },
  arrow: { position: 'absolute' },
});
