import { useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { GestureDetector, GestureStateManager, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedProps, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { clamp, heardAs, play, progress, springs, toValue, useHover, useNotches, useTheme } from '../../foundation';
import { Name } from './Name';
import { follow, type Grip, SWEEP, take, thrown } from './turn';

export type KnobProps = {
  value: number;
  /** Called for every step it passes while a finger or a throw turns it. */
  onChange: (value: number) => void;
  /** Called once, when it has come to rest. */
  onSettle?: (value: number) => void;
  min: number;
  max: number;
  /** Give it only when the steps matter: each one then ticks. Without it, it moves in hundredths and is silent. */
  step?: number;
  /** Where the arc begins. `min` unless you say; the middle for anything that goes both ways, such as a balance. */
  from?: number;
  /** Where a double tap takes it back to. `from` unless you say. */
  defaultValue?: number;
  /** Width and height of the knob with its arc, 56 to 96 points. The name above it comes on top of that. */
  size?: number;
  /** Printed above the knob and read out. */
  label: string;
  /** Where the name stands above the knob. */
  align?: 'left' | 'center';
  /** How a value is written, in place of the name while it turns, and how it is read out. */
  format?: (value: number) => string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** A small flat knob for a group of them. Go round with it, or straight up and down. */
export function Knob({
  value,
  onChange,
  onSettle,
  min,
  max,
  step,
  from = min,
  defaultValue = from,
  size = 76,
  label,
  align = 'center',
  format = String,
  haptics = true,
  style,
}: KnobProps) {
  const theme = useTheme();
  const body = theme.dark ? '#3a3c42' : '#ffffff';

  const by = step ?? (max - min) / 100;
  const steps = (max - min) / by;
  const { position, count, index, grab, drag, release, adjustable } = useNotches(
    { value, onChange, onSettle, min, max, step: by, haptics: haptics && step !== undefined },
    { give: steps * 0.05, carry: 0.14 },
  );
  const shown = format(toValue(index, min, by));

  // The value stays readable for a moment after the finger has gone.
  const [reading, setReading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const read = (now: boolean) => {
    clearTimeout(timer.current);
    if (now) setReading(true);
    else timer.current = setTimeout(() => setReading(false), LINGER);
  };

  const centre = size / 2;
  const grip = useSharedValue<Grip | null>(null);
  const held = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    // @ts-expect-error Missing from the types. The knob is held at once, and the page scrolls from beside it.
    touchAction: 'none',
    onTouchesDown: (e) => {
      const { x, y } = e.changedTouches[0];
      // The corners of the box around it belong to the page.
      if (Math.hypot(x - centre, y - centre) > centre) GestureStateManager.fail(e.handlerTag);
    },
    onBegin: (e) => {
      const [x, y] = [e.x - centre, e.y - centre];
      if (Math.hypot(x, y) > centre) return;
      grab();
      grip.value = take(x, y, centre);
      held.value = withSpring(1, springs.track);
      scheduleOnRN(read, true);
    },
    onUpdate: (e) => {
      if (!grip.value) return;
      const next = follow(grip.value, e.x - centre, e.y - centre, centre);
      grip.value = next.grip;
      if (next.by) drag(next.by * count);
    },
    onDeactivate: (e) => {
      if (grip.value && !e.canceled) release(thrown(grip.value, e.velocityX, e.velocityY, centre) * count);
    },
    onFinalize: () => {
      if (!grip.value) return;
      grip.value = null;
      release(0);
      held.value = withSpring(0, springs.settle);
      scheduleOnRN(read, false);
    },
  });

  const set = (next: number) => {
    onChange(next);
    onSettle?.(next);
  };
  const reset = () => {
    if (haptics) play('land');
    set(defaultValue);
  };
  const again = useTapGesture({
    numberOfTaps: 2,
    maxDelay: 260,
    maxDistance: 10,
    // @ts-expect-error As above.
    touchAction: 'none',
    onActivate: () => scheduleOnRN(reset),
  });
  const gesture = useSimultaneousGestures(pan, again);

  const { over, hover } = useHover();
  const share = useDerivedValue(() => (count ? position.value / count : 0));
  const turned = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(share.value - 0.5) * SWEEP}deg` }, { scale: 1 + 0.03 * over.value + 0.03 * held.value }],
  }));
  const disc = size - 2 * (ARC + GAP);
  const long = disc * 0.36;

  return (
    <View style={[{ width: size }, style]}>
      <Name name={label} value={shown} reading={reading} align={align} size={15} color={theme.ink} />
      <GestureDetector gesture={gesture}>
        <View
          {...adjustable}
          {...hover}
          accessibilityLabel={label}
          {...heardAs({ text: shown })}
          onAccessibilityAction={(e) => {
            // A tenth at a time: a hundred double taps from one end to the other would be no use to anybody.
            const jump = step ?? (max - min) / 10;
            set(clamp(toValue(index, min, by) + (e.nativeEvent.actionName === 'increment' ? jump : -jump), min, max));
          }}
          style={[styles.knob, { width: size, height: size, borderRadius: centre }]}
        >
          <Arc size={size} origin={progress(from, min, max)} share={share} track={theme.press} fill={theme.slab} />
          <Animated.View style={[styles.disc, { left: ARC + GAP, top: ARC + GAP, width: disc, height: disc, borderRadius: disc / 2, backgroundColor: body, boxShadow: theme.dark ? DARK_SHADOW : SHADOW }, turned]}>
            <View style={[styles.mark, { left: disc / 2 - 2, height: long, backgroundColor: theme.slab }]} />
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

type ArcProps = { size: number; origin: number; share: SharedValue<number>; track: string; fill: string };

/** Fills from its origin, clockwise for more and the other way for less. */
function Arc({ size, origin, share, track, fill }: ArcProps) {
  const r = size / 2 - ARC / 2;
  const whole = (r * SWEEP * Math.PI) / 180;
  const [more, less] = [(1 - origin) * whole, origin * whole];
  const up = useAnimatedProps(() => ({ strokeDashoffset: more * (1 - progress(share.value, origin, 1)) }), [more, origin]);
  const down = useAnimatedProps(() => ({ strokeDashoffset: less * (1 - progress(share.value, origin, 0)) }), [less, origin]);
  const line = { fill: 'none', strokeWidth: ARC };
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path {...line} d={arc(size / 2, r, 0, 1)} stroke={track} />
      {more ? <AnimatedPath {...line} d={arc(size / 2, r, origin, 1)} stroke={fill} strokeDasharray={[more, more + 1]} animatedProps={up} /> : null}
      {less ? <AnimatedPath {...line} d={arc(size / 2, r, origin, 0)} stroke={fill} strokeDasharray={[less, less + 1]} animatedProps={down} /> : null}
    </Svg>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** A piece of the ring as a path, from one share of the scale to another. */
function arc(c: number, r: number, from: number, to: number) {
  const at = (share: number) => {
    const a = (((clamp(share, 0, 1) - 0.5) * SWEEP) / 180) * Math.PI;
    return `${(c + Math.sin(a) * r).toFixed(2)} ${(c - Math.cos(a) * r).toFixed(2)}`;
  };
  return `M${at(from)}A${r} ${r} 0 ${Math.abs(to - from) * SWEEP > 180 ? 1 : 0} ${to > from ? 1 : 0} ${at(to)}`;
}

/** The arc's width, and the space between it and the disc. */
const ARC = 4;
const GAP = 5;
/** Milliseconds the value stays after the finger has gone. */
const LINGER = 700;

const SHADOW = '0px 0px 0px 0.5px rgba(16,20,32,0.1), 0px 2px 3px rgba(16,20,32,0.12), 0px 8px 14px -4px rgba(16,20,32,0.22)';
const DARK_SHADOW = 'inset 0px 1px 0px rgba(255,255,255,0.12), 0px 6px 12px -2px rgba(0,0,0,0.6)';

const styles = StyleSheet.create({
  knob: { marginTop: 10, userSelect: 'none', cursor: 'pointer' },
  disc: { position: 'absolute' },
  mark: { position: 'absolute', top: 5, width: 4, borderRadius: 2 },
});
