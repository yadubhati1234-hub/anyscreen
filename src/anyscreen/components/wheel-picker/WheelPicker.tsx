import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { alpha, clamp, gradient, heardAs, isDark, Lacquer, ltr, mod, tabular, useNotches, useTheme } from '../../foundation';
import { coast, type Drum, drumOf, FRICTION, onScreen, sameLap, spacing, underFinger } from './drum';

export type WheelColumn = {
  /** Read out by VoiceOver and TalkBack, for example "Hour". */
  label: string;
  values: readonly string[];
  /** Runs round without an end. */
  loop?: boolean;
  /** In points. Columns without one share what is left. */
  width?: number;
};

export type WheelPickerProps = {
  /** From left to right. The first is set against its right edge and the last against its left, so that they read as one line. */
  columns: readonly WheelColumn[];
  /** The chosen entry of each column, counted from 0. */
  value: readonly number[];
  /** Called on every number passed, including while the drum spins. */
  onChange: (value: number[]) => void;
  /** Called when a column comes to rest. */
  onSettle?: (value: number[]) => void;
  height?: number;
  /** Size of the type. Goes with the height unless you say. */
  size?: number;
  /** Printed on a narrow ring that stands still between two columns, such as ":". */
  separator?: string;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A drum with numbers printed on it. Every column is a ring of the same drum. The light
 * belongs to the room, so it lies over the numbers and stays where it is while they turn under it.
 */
export function WheelPicker({ columns, value, onChange, onSettle, height = 300, size = height * 0.213, separator, haptics, style }: WheelPickerProps) {
  const theme = useTheme();
  const drum = useMemo(() => drumOf(height, EYE), [height]);
  const [face, print, cut] = theme.dark ? ['#1f2024', theme.ink, '#000000'] : ['#ffffff', theme.ink, '#dcdee3'];

  // Two rings can turn at once, so each adds its step to the newest value and not to the last one drawn.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  const put = (column: number, entry: number) => {
    const next = [...latest.current];
    next[column] = entry;
    latest.current = next;
    return next;
  };

  return (
    <View style={[styles.root, { height }, ltr, style]}>
      {theme.dark ? null : <View style={[styles.shadow, { height }]} />}
      <View style={styles.drum}>
        {theme.dark ? <Lacquer shape="rod" tone={face} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: face }]} />}
        <View style={[StyleSheet.absoluteFill, styles.light, turnedAway(theme.dark ? '#000000' : '#5d6470', theme.dark ? 1 : 0.34)]} />
        <View style={styles.rings}>
          {columns.map((column, i) => (
            // A list of another length is another ring, so it starts afresh.
            <Fragment key={`${i} ${column.values.length}`}>
              {i > 0 ? <Collar text={separator} size={size} color={print} cut={cut} /> : null}
              <Wheel
                {...column}
                chosen={value[i]}
                align={columns.length === 1 ? 'center' : i === 0 ? 'right' : i === columns.length - 1 ? 'left' : 'center'}
                drum={drum}
                size={size}
                color={print}
                haptics={haptics}
                onChange={(entry) => onChange(put(i, entry))}
                onSettle={(entry) => onSettle?.(put(i, entry))}
              />
            </Fragment>
          ))}
        </View>
        <View style={[StyleSheet.absoluteFill, styles.shade, theme.dark ? shadeOf((40 * size) / height, face) : paleOf((40 * size) / height, face)]} />
      </View>
    </View>
  );
}

type WheelProps = WheelColumn & {
  chosen: number;
  align: 'left' | 'center' | 'right';
  drum: Drum;
  size: number;
  color: string;
  haptics?: boolean;
  onChange: (entry: number) => void;
  onSettle: (entry: number) => void;
};

function Wheel({ label, values, loop = false, width, chosen, align, drum, size, color, haptics, onChange, onSettle }: WheelProps) {
  const { length } = values;
  // A loop is a strip too long for anyone to reach its end. `at` is the place on it that shows the chosen entry.
  const [at, setAt] = useState(loop ? chosen + length * LAPS : chosen);
  const wanted = loop ? sameLap(at, chosen, length) : chosen;
  if (wanted !== at) setAt(wanted);

  const { position, count, index, grab, drag, release, adjustable } = useNotches(
    {
      value: wanted,
      min: 0,
      max: loop ? length * LAPS * 2 - 1 : length - 1,
      majorEvery: length,
      haptics,
      onChange: (i) => {
        setAt(i);
        onChange(mod(i, length));
      },
      onSettle: (i) => onSettle(mod(i, length)),
    },
    { give: 0.8, carry: CARRY },
  );

  const turnTo = (i: number) => {
    setAt(i);
    onChange(mod(i, length));
    onSettle(mod(i, length));
  };

  const calm = useReducedMotion();
  const notch = spacing(drum, size);
  const held = useSharedValue(0);
  const touch = useSharedValue({ x: 0, y: 0, still: true, dragged: false });

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    failOffsetX: [-14, 14],
    onBegin: (e) => {
      const still = Math.abs(position.value - Math.round(position.value)) < 0.02;
      touch.value = { x: e.x, y: e.y, still, dragged: false };
      grab();
    },
    onActivate: (e) => {
      touch.value = { ...touch.value, dragged: true };
      held.value = underFinger(drum, e.y - drum.half);
    },
    onUpdate: (e) => {
      const angle = underFinger(drum, e.y - drum.half);
      drag((held.value - angle) / notch);
      held.value = angle;
    },
    onDeactivate: (e) => {
      const y = e.y - drum.half;
      const speed = ((underFinger(drum, y - 0.5) - underFinger(drum, y + 0.5)) * e.velocityY) / notch;
      const to = Math.round(position.value + coast(speed));
      // With less motion asked for, it stops where the finger leaves it. Jumping ahead would lose the number.
      if (e.canceled || calm) release(0);
      else if (Math.abs(speed) < SLOW || to < 0 || to > count) release(clamp(speed, -HARD, HARD));
      else {
        // The shared release is one spring, over in half a second however hard the throw. A heavy drum runs on: it leaves
        // the finger at exactly the finger's speed, and friction brings it to rest on a number.
        const duration = (1000 * FRICTION * (to - position.value)) / speed;
        position.value = withTiming(to, { duration, easing: Easing.out(Easing.poly(FRICTION)) }, (finished) => {
          if (finished) release(0);
        });
      }
    },
    onFinalize: (e) => {
      const { x, y, still, dragged } = touch.value;
      if (dragged) return;
      release(0);
      // A tap brings the number under it to the front. A touch that stopped the drum does only that.
      const steps = Math.round(underFinger(drum, y - drum.half) / notch);
      const to = clamp(Math.round(position.value) + steps, 0, count);
      if (still && steps !== 0 && Math.hypot(e.x - x, e.y - y) < 8) scheduleOnRN(turnTo, to);
    },
  });

  // As many as can be seen, and a few round the back that change their text before they come up again.
  const slots = 2 * Math.ceil(Math.PI / 2 / notch) + 3;

  return (
    <GestureDetector gesture={pan}>
      <View
        {...adjustable}
        accessibilityLabel={label}
        {...heardAs({ text: values[mod(index, length)] })}
        style={width === undefined ? styles.share : { width }}
      >
        {Array.from({ length: slots }, (_, slot) => {
          const i = slot + slots * Math.round((index - slot) / slots);
          return (
            <Print key={slot} slot={slot} slots={slots} position={position} count={count} notch={notch} drum={drum} size={size} color={color} align={align}>
              {(loop ? values[mod(i, length)] : values[i]) ?? ''}
            </Print>
          );
        })}
      </View>
    </GestureDetector>
  );
}

type PrintProps = {
  slot: number;
  slots: number;
  position: SharedValue<number>;
  count: number;
  notch: number;
  drum: Drum;
  size: number;
  color: string;
  align: 'left' | 'center' | 'right';
  children: string;
};

/** One number on the surface. Once it has gone round the back it comes up on the other side as another one. */
const Print = memo(function Print({ slot, slots, position, count, notch, drum, size, color, align, children }: PrintProps) {
  const turned = useAnimatedStyle(() => {
    const i = slot + slots * Math.round((position.value - slot) / slots);
    const angle = (i - position.value) * notch;
    const { y, scale } = onScreen(drum, angle);
    return {
      opacity: i < 0 || i > count || Math.abs(angle) > Math.PI / 2 ? 0 : clamp((Math.cos(angle) - 0.17) / 0.3, 0, 1),
      transform: [{ perspective: drum.eye }, { translateY: y }, { rotateX: `${-angle}rad` }, { scale }],
    };
  });
  const box = { left: size * 0.12 + 3, right: size * 0.12 + 3, top: drum.half - size * 0.6 };
  return (
    <Animated.Text
      allowFontScaling={false}
      numberOfLines={1}
      style={[styles.print, tabular, box, { color, fontSize: size, lineHeight: size * 1.2, textAlign: align, transformOrigin: align }, turned]}
    >
      {children}
    </Animated.Text>
  );
});

/** What lies between two rings: one groove, or a narrow ring that stands still between two of them. */
function Collar({ text, size, color, cut }: { text?: string; size: number; color: string; cut: string }) {
  // The dots of a colon sit on the baseline. Between two numbers they belong in the middle.
  const lift = text === ':' ? size * -0.09 : 0;
  return (
    <View style={[styles.collar, { width: text ? size * 0.44 : 0 }]}>
      <Text allowFontScaling={false} style={[styles.separator, { color, fontSize: size, lineHeight: size * 1.2, transform: [{ translateY: lift }] }]}>
        {text}
      </Text>
      <Groove color={cut} style={{ left: -4.75 }} />
      {text ? <Groove color={cut} style={{ right: -1.5 }} /> : null}
    </View>
  );
}

/** The ring on its left rounds off into shadow. The one on its right has an edge that catches the light. */
function Groove({ color, style }: { color: string; style: ViewStyle }) {
  return (
    <View style={[styles.groove, style]}>
      <View style={[styles.shoulder, color === '#000000' ? SHOULDER : SOFT_SHOULDER]} />
      <View style={[styles.cut, { backgroundColor: color }]} />
      <View style={[styles.lip, LIP]} />
    </View>
  );
}

/** How far away the eye is, in points. Closer makes the drum look rounder, and soon like a toy. */
const EYE = 900;
/** Laps of a loop in either direction before its strip ends. */
const LAPS = 500;
/** With this much, the shared spring starts at the finger's speed and neither pushes nor brakes. For a nudge, not a throw. */
const CARRY = 0.2;
/** In steps per second. Slower than the first is a nudge, not a throw. Faster than the second would carry a hard end out of sight. */
const SLOW = 5;
const HARD = 16;

/** Light spilling out around the strip, and the table coming up from below. */
// Numbers near the edges turn away from the light with the drum they are printed on.
const turnedAway = (shadow: string, deep: number) =>
  gradient(
    `linear-gradient(180deg, ${[[0, 0.28], [16, 0.06], [34, 0], [62, 0], [84, 0.1], [100, 0.32]].map(([at, much]) => `${alpha(shadow, much * deep)} ${at}%`).join(', ')})`,
  );
/** Clear in front, for `front` percent either way. From there the drum turns away from the light, and gets darker all the way round. */
const shadeOf = (front: number, gloss: string) => {
  const dark = shadowIn(gloss);
  const stops = [
    [0, 0.8], [6, 0.68], [16, 0.52], [50 - front * 2, 0.4], [50 - front, 0],
    [50 + front, 0], [50 + front * 2, 0.44], [84, 0.58], [94, 0.74], [100, 0.86],
  ];
  return gradient(`linear-gradient(180deg, ${stops.map(([at, deep]) => `${dark(deep)} ${at}%`).join(', ')})`);
};
/** On white, the numbers fade into the paper instead of into shadow, or the drum would look dirty. */
const paleOf = (front: number, paper: string) => {
  const stops = [
    [0, 0.96], [8, 0.86], [20, 0.68], [50 - front * 1.6, 0.52], [50 - front, 0],
    [50 + front, 0], [50 + front * 1.6, 0.52], [80, 0.68], [92, 0.86], [100, 0.96],
  ];
  return gradient(`linear-gradient(180deg, ${stops.map(([at, much]) => `${alpha(paper, much)} ${at}%`).join(', ')})`);
};
/**
 * Black over a colour turns it brown. A colour in its own shadow gets deeper instead: yellow goes to amber, orange to
 * red. Multiplying it by itself does that, as light does when it bounces twice.
 */
const shadowIn = (gloss: string) => {
  if (isDark(gloss)) return (deep: number) => `rgba(0,0,0,${deep})`;
  const own = (gloss.length === 4 ? gloss.replace(/[0-9a-f]/gi, '$&$&') : gloss).match(/[0-9a-f]{2}/gi) ?? [];
  const twice = own.slice(0, 3).map((c) => Math.round(((parseInt(c, 16) / 255) ** 2) * 215));
  return (deep: number) => `rgba(${twice.map((c) => c + 25).join(',')},${deep})`;
};
const SHOULDER = gradient('linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.75) 100%)');
const SOFT_SHOULDER = gradient('linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.2) 100%)');
const LIP = gradient('linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0) 100%)');

const styles = StyleSheet.create({
  root: { width: '100%', userSelect: 'none' },
  // Wider than the screen, because the drum is too: its shadow doesn't end where the glass does.
  shadow: {
    position: 'absolute',
    left: -80,
    right: -80,
    boxShadow: '0px 1px 2px rgba(20,24,32,0.16), 0px 8px 16px -8px rgba(20,24,32,0.14)',
  },
  drum: { flex: 1, overflow: 'hidden' },
  light: { pointerEvents: 'none' },
  shade: { pointerEvents: 'none' },
  rings: { flex: 1, flexDirection: 'row' },
  share: { flex: 1 },
  print: { position: 'absolute', fontWeight: '500', includeFontPadding: false },
  collar: { alignItems: 'center', justifyContent: 'center' },
  separator: { fontWeight: '500', includeFontPadding: false },
  groove: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row', pointerEvents: 'none' },
  shoulder: { width: 4 },
  cut: { width: 1.5 },
  lip: { width: 0.75 },
});
