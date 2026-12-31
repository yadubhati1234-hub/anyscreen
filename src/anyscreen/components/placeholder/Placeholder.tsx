import { cloneElement, isValidElement, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';
import { type HostInstance, type StyleProp, StyleSheet, Text, type TextProps, type TextStyle, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useMeasure } from '../../foundation';
import { useLight } from './light';
import { barOf, comeOf, lasting, lengthsOf, type Type, typeOf } from './lines';
import { Shape } from './Shape';

export type PlaceholderProps = {
  /** Set it once the content is there. Set it back, and the content goes the way it came. */
  ready: boolean;
  /**
   * What is waited for. A `Text` is drawn as bars in its own size and line height, even while it is still empty. Anything
   * else is drawn as one shape as large as itself, so give it its size.
   */
  children?: ReactNode;
  /** How many lines a text will have. If that is right, nothing moves when it arrives. */
  lines?: number;
  /** The length of the last line, as a share of the width. */
  last?: number;
  /** For a picture without a size of its own: width divided by height. */
  image?: number;
  /** Corners. By default those of the child, and a little round for bars. */
  radius?: number;
  /** Said once for the whole screen, by whichever placeholder is first. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

type Box = { x: number; y: number; width: number; height: number };

/** Holds the place of a text or a picture, lit by the one light all placeholders share, and lets it come up when it's there. */
export function Placeholder({ ready, children, lines = 1, last = lines > 1 ? 0.58 : 0.7, image, radius, label = 'Loading', style }: PlaceholderProps) {
  const still = useReducedMotion();
  const measure = useMeasure();
  const { fontScale, height: tall } = useWindowDimensions();
  const home = useRef<HostInstance>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [stage, setStage] = useState<'waiting' | 'moving' | 'there'>(ready ? 'there' : 'waiting');
  const [wasReady, setWasReady] = useState(ready);
  if (ready !== wasReady) {
    setWasReady(ready);
    setStage('moving');
  }
  // What leaves is what was there, not the empty text that has taken its place.
  const [kept, setKept] = useState(children);
  if (ready && kept !== children) setKept(children);
  const content = ready || stage === 'moving' ? (ready ? children : kept) : children;

  const child = isValidElement<TextProps>(content) && content.type === Text ? (content as ReactElement<TextProps>) : null;
  const flat = StyleSheet.flatten((child ?? (isValidElement<{ style?: TextStyle }>(content) ? content : null))?.props.style as TextStyle) ?? {};
  const type = child ? typeOf(flat, child.props.allowFontScaling === false ? 1 : Math.min(fontScale, child.props.maxFontSizeMultiplier || fontScale)) : null;
  // As many as there turn out to be, once the text can be measured.
  const count = type ? Math.max(1, ready && box ? Math.round(box.height / type.line) : lines) : 1;

  /** Milliseconds since the content began to come. */
  const at = useSharedValue(ready ? 1e4 : 0);
  const known = box !== null;
  const top = box?.y ?? 0;
  useEffect(() => {
    if (stage !== 'moving' || !known) return;
    const all = lasting(count);
    const rest = () => setStage(ready ? 'there' : 'waiting');
    const over = (done?: boolean) => {
      'worklet';
      if (done) scheduleOnRN(rest);
    };
    // Reduced motion leaves a plain fade, which is allowed to take its time.
    const way = { easing: Easing.linear, reduceMotion: ReduceMotion.Never };
    if (at.value > all) at.value = all;
    at.value = ready
      ? withDelay(Math.max(0, top / tall) * DOWN, withTiming(all, { ...way, duration: all }, over), ReduceMotion.Never)
      : withTiming(0, { ...way, duration: 260 }, over);
  }, [stage, ready, known, count, top, tall, at]);

  const leads = useLight(!ready, label);
  const place = () => measure(home, (to) => setBox((old) => (old && old.x === to.x && old.y === to.y && old.width === to.width && old.height === to.height ? old : to)));

  const there = stage === 'there';
  const corner = radius ?? (type ? type.size * 0.16 : (flat.borderRadius as number | undefined) ?? 0);
  const least = type ? { minHeight: lines * type.line } : image ? { aspectRatio: image } : null;
  const shared = { at, still, radius: corner, box };
  return (
    <View
      ref={home}
      collapsable={false}
      onLayout={place}
      accessible={leads}
      accessibilityLabel={leads ? label : undefined}
      accessibilityRole={leads ? 'progressbar' : undefined}
      aria-busy={!ready}
      style={[there ? null : least, style]}
    >
      <View aria-hidden={!ready} importantForAccessibility={ready ? 'auto' : 'no-hide-descendants'} style={[there ? null : styles.unseen, image ? styles.fill : null]}>
        {content}
      </View>
      {there ? null : type ? (
        lengthsOf(count, last).map((length, i) => (
          <Line key={i} {...shared} i={i} type={type} length={length}>
            {stage === 'moving' && child ? cloneElement(child, { accessible: false }) : null}
          </Line>
        ))
      ) : (
        <Block {...shared}>{stage === 'moving' ? content : null}</Block>
      )}
    </View>
  );
}

type PieceProps = { at: SharedValue<number>; still: boolean; radius: number; box: Box | null; children: ReactNode };

/** One line of type. Its bar sinks to the baseline, and the line comes up from behind it. */
function Line({ i, type, length, at, still, radius, box, children }: PieceProps & { i: number; type: Type; length: number }) {
  const bar = barOf(type);
  const sink = useAnimatedStyle(() => {
    const come = comeOf(i, at.value);
    if (still) return { opacity: 1 - come };
    return { opacity: 1 - Math.max(0, come * 2 - 1), transform: [{ translateY: (bar.height / 2) * Math.min(1, come * 1.4) }, { scaleY: Math.max(0.02, 1 - come * 1.4) }] };
  });
  const rise = useAnimatedStyle(() => {
    const come = comeOf(i, at.value);
    return { opacity: still ? come : Math.min(1, come * 3), transform: [{ translateY: still ? 0 : (1 - come) * type.line * 0.8 }] };
  });
  const top = i * type.line;
  const tail = type.line * 0.1;
  const head = i ? tail : 0;
  const width = box?.width;
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.bar, { top: top + bar.top, height: bar.height, width: `${length * 100}%` }, sink]}>
        <Shape at={box ? { x: box.x, y: box.y + top + bar.top } : undefined} style={{ left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius }} />
      </Animated.View>
      {children && width ? (
        // The outer window stays, the inner one moves with the line and hides the lines above and below it. In tight type the tails
        // of letters such as g hang into the next line, so each window gives its first tenth to the one above.
        <View aria-hidden pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[styles.window, { top, height: type.line + tail }]}>
          <Animated.View style={[styles.window, { top: head, height: type.line + tail - head }, rise]}>
            <View style={{ width, marginTop: -top - head }}>{children}</View>
          </Animated.View>
        </View>
      ) : null}
    </>
  );
}

/** A picture, or anything else that isn't type. It is uncovered from its top edge down, without moving itself. */
function Block({ at, still, radius, box, children }: PieceProps) {
  const height = box?.height ?? 0;
  const cover = useAnimatedStyle(() => ({ opacity: still ? 1 - comeOf(0, at.value) : 1 }));
  const window = useAnimatedStyle(() => {
    const come = comeOf(0, at.value);
    return { opacity: still ? come : 1, transform: [{ translateY: still ? 0 : (come - 1) * height }] };
  });
  const content = useAnimatedStyle(() => ({ transform: [{ translateY: still ? 0 : (1 - comeOf(0, at.value)) * height }] }));
  return (
    <View aria-hidden pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius }]}>
      <Animated.View style={[StyleSheet.absoluteFill, cover]}>
        <Shape at={box ?? undefined} style={StyleSheet.absoluteFill as ViewStyle} />
      </Animated.View>
      {children && height ? (
        <Animated.View style={[StyleSheet.absoluteFill, styles.clip, window]}>
          <Animated.View style={[StyleSheet.absoluteFill, content]}>{children}</Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** What stands at the bottom of the screen begins this many milliseconds after what stands at the top. */
const DOWN = 180;

const styles = StyleSheet.create({
  unseen: { opacity: 0 },
  fill: { ...StyleSheet.absoluteFill },
  bar: { position: 'absolute', left: 0 },
  window: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  clip: { overflow: 'hidden', borderCurve: 'continuous' },
});
