import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Image, type ImageSourcePropType, type StyleProp, StyleSheet, Text, type TextProps, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { alpha, type Feel, Icon, type IconName, Press, spring, type Theme, useTheme } from '..';

/**
 * The one style all pieces share. Sizes sit on a grid of 4, text has six sizes and two weights,
 * and the theme's colour is kept for the main action and for what is picked.
 */
export const PAD = 20;
export const R = { card: 26, box: 16, key: 14, small: 10 };
export const calm = spring(0.34, 1);
export const quick = spring(0.2, 1);
/** The light under a row inside a box: rounded, and a little away from the box's edge. */
export const LIT = { left: 5, right: 5, top: 3, bottom: 3, borderRadius: 11 };

const SIZES = {
  huge: { fontSize: 44, lineHeight: 50, letterSpacing: -1.4, fontWeight: '500' },
  big: { fontSize: 24, lineHeight: 30, letterSpacing: -0.5, fontWeight: '500' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.25, fontWeight: '500' },
  text: { fontSize: 15, lineHeight: 20, letterSpacing: -0.12, fontWeight: '400' },
  strong: { fontSize: 15, lineHeight: 20, letterSpacing: -0.12, fontWeight: '500' },
  small: { fontSize: 13, lineHeight: 18, letterSpacing: -0.02, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

/** The ground of quiet buttons, fields and tracks. In the dark it is lighter than the card, so that they stand out. */
export const fill = (theme: Theme) => (theme.dark ? 'rgba(255,255,255,0.085)' : theme.well);

type Tone = 'ink' | 'quiet' | 'tint' | 'good' | 'bad' | 'onSlab';

export function T({ as = 'text', tone = 'ink', even, style, ...rest }: TextProps & { as?: keyof typeof SIZES; tone?: Tone; even?: boolean }) {
  const theme = useTheme();
  return <Text {...rest} style={[SIZES[as], { color: theme[tone] }, even && { fontVariant: ['tabular-nums'] }, style]} />;
}

/** A card that takes the height of what is in it, and glides there when that changes. */
export function Card({ children, label }: { children: ReactNode; label: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={label}
      style={[
        styles.card,
        {
          backgroundColor: theme.raised,
          borderColor: theme.dark ? 'rgba(255,255,255,0.09)' : 'rgba(16,18,24,0.07)',
          boxShadow: theme.dark ? undefined : '0px 1px 2px rgba(16,18,24,0.04), 0px 16px 40px -20px rgba(16,18,24,0.16)',
        },
      ]}
    >
      <Grow>{children}</Grow>
    </View>
  );
}

/** Its height follows its content. */
export function Grow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const height = useSharedValue(-1);
  const [ready, setReady] = useState(false);
  const tall = useAnimatedStyle(() => (height.value < 0 ? {} : { height: height.value }));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, style, tall]}>
      <View
        style={ready ? styles.top : null}
        onLayout={(e) => {
          const to = e.nativeEvent.layout.height;
          height.value = height.value < 0 || still ? to : withSpring(to, calm);
          if (!ready) setReady(true);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

/** Comes up softly when it is mounted. Give it another `key` when its content becomes something else. */
export function Arrive({ children, from = 6, wait = 0, style }: { children: ReactNode; from?: number; wait?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const here = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    here.value = withDelay(wait, withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }));
  }, [here, wait]);
  const look = useAnimatedStyle(() => ({ opacity: here.value, transform: [{ translateY: from * (1 - here.value) }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

/** Says no: shakes its content each time `times` goes up. */
export function Shake({ times, children }: { times: number; children: ReactNode }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (times) x.value = withSequence(...[7, -6, 4, -2, 0].map((v) => withTiming(v, { duration: 60 })));
  }, [times, x]);
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={look}>{children}</Animated.View>;
}

export function Spinner({ size = 16, color }: { size?: number; color?: string }) {
  const theme = useTheme();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [turn]);
  const look = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  const c = color ?? theme.ink;
  return <Animated.View style={[{ width: size, height: size, borderRadius: size, borderWidth: 2, borderColor: alpha(c, 0.25), borderTopColor: c }, look]} />;
}

export type Going = 'idle' | 'busy' | 'done';

type BtnProps = {
  label: string;
  icon?: IconName;
  /** `main` for the one thing to do here, `soft` for the others, `quiet` for going back or leaving things as they are. */
  kind?: 'main' | 'soft' | 'quiet' | 'plain' | 'bad';
  going?: Going;
  /** Shown while `going` is busy and done. */
  busy?: string;
  done?: string;
  disabled?: boolean;
  feel?: Feel;
  /** For screen readers, where the label alone doesn't say it. */
  says?: string;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
};

export function Btn({ label, icon, kind = 'soft', going = 'idle', busy, done, disabled, feel, says, style, onPress }: BtnProps) {
  const theme = useTheme();
  const ink = kind === 'quiet' ? (disabled ? theme.quiet : theme.ink) : kind === 'bad' ? theme.bad : kind === 'main' && !disabled ? theme.onSlab : theme.tint;
  const back = kind === 'main' && !disabled ? theme.slab : kind === 'plain' ? 'transparent' : kind === 'bad' ? alpha(theme.bad, theme.dark ? 0.16 : 0.08) : kind === 'quiet' ? fill(theme) : theme.wash;
  const text = going === 'busy' ? (busy ?? label) : going === 'done' ? (done ?? label) : label;
  const paint = going === 'done' && kind !== 'main' ? theme.good : ink;
  return (
    <Press
      accessibilityLabel={going === 'idle' ? (says ?? label) : text}
      accessibilityState={{ busy: going === 'busy', disabled: !!disabled }}
      disabled={disabled || going === 'busy'}
      feel={feel}
      onPress={onPress}
      style={[styles.btn, { backgroundColor: back }, style]}
    >
      <Arrive key={going} from={4} style={[styles.inBtn, disabled && kind !== 'quiet' ? { opacity: 0.62 } : null]}>
        {going === 'busy' ? <Spinner color={paint} /> : going === 'done' ? <Icon name="check" size={18} color={paint} weight={2.25} /> : icon ? <Icon name={icon} size={18} color={paint} weight={1.9} /> : null}
        <T as="strong" numberOfLines={1} style={{ color: paint }}>
          {text}
        </T>
      </Arrive>
    </Press>
  );
}

type KeyProps = { icon: IconName; /** Drawn instead of the icon. */ art?: (color: string) => ReactNode; /** Degrees to turn the icon by. */ turn?: number; label: string; on?: boolean; main?: boolean; size?: number; disabled?: boolean; bare?: boolean; /** Lighter, for a key that lies on a grey ground. */ lifted?: boolean; color?: string; feel?: Feel; expanded?: boolean; onPress: () => void };

/** A round key with only an icon. */
export function Key({ icon, art, turn = 0, label, on, main, size = 40, disabled, bare, lifted, color, feel, expanded, onPress }: KeyProps) {
  const theme = useTheme();
  const paint = color ?? (main ? theme.onSlab : on ? theme.tint : theme.ink);
  return (
    <Press
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: on, expanded }}
      disabled={disabled}
      feel={feel}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      onPress={onPress}
      style={[styles.key, { width: size, height: size, backgroundColor: main ? theme.slab : on ? theme.wash : bare ? 'transparent' : lifted ? (theme.dark ? '#3a3c43' : theme.raised) : fill(theme), opacity: disabled ? 0.38 : 1 }]}
    >
      <View style={{ transform: [{ rotate: `${turn}deg` }] }}>
        {art ? art(paint) : <Icon name={icon} size={main ? size * 0.44 : 20} weight={1.9} color={paint} />}
      </View>
    </Press>
  );
}

/** Two to five choices on one track. */
export function Pick<V extends string | number>({ options, value, onChange, label, small, onPage }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string; small?: boolean; /** Darker, for a track that lies on the page and not on a card. */ onPage?: boolean }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const found = options.findIndex((o) => o.value === value);
  const at = Math.max(0, found);
  const step = width / options.length;
  const x = useSharedValue(at);
  useEffect(() => {
    x.value = withSpring(at, calm);
  }, [at, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * step }], width: step }), [step]);
  const tall = small ? 34 : 40;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.pick, { backgroundColor: onPage && !theme.dark ? theme.press : fill(theme), borderRadius: small ? 12 : R.key }]}>
      <View style={styles.row} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width && found >= 0 ? <Animated.View style={[styles.thumb, { backgroundColor: theme.dark ? '#3a3c43' : theme.raised, borderRadius: small ? 9 : 11 }, thumb]} /> : null}
        {options.map((o) => (
          <Press key={o.value} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }} accessibilityLabel={o.label} feel="tick" onPress={() => onChange(o.value)} style={[styles.choice, { height: tall }, small && { paddingHorizontal: 12 }]}>
            <T as={small ? 'small' : 'strong'} tone={o.value === value ? 'ink' : 'quiet'} numberOfLines={1} style={{ fontWeight: '500' }}>
              {o.label}
            </T>
          </Press>
        ))}
      </View>
    </View>
  );
}

export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  const theme = useTheme();
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(on ? 1 : 0, quick);
  }, [on, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 18 * x.value }] }));
  return (
    <Press accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} feel="notch" onPress={() => onChange(!on)} style={styles.reach}>
      <View style={[styles.toggle, { backgroundColor: on ? theme.slab : theme.dark ? '#3a3c43' : '#d5d7dc' }]}>
        <Animated.View style={[styles.knob, on && { backgroundColor: theme.onSlab }, knob]} />
      </View>
    </Press>
  );
}

export function Face({ source, size = 40 }: { source: ImageSourcePropType; size?: number }) {
  return <Image accessibilityIgnoresInvertColors source={source} style={{ width: size, height: size, borderRadius: size }} />;
}

export const Line = () => <View style={{ height: 1, backgroundColor: useTheme().line }} />;

/** What went wrong and what to do about it, on one line of its own. */
export function Trouble({ children, action, onPress }: { children: string; action?: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Arrive style={[styles.trouble, { backgroundColor: alpha(theme.bad, theme.dark ? 0.16 : 0.07) }]}>
      <Icon name="alert" size={18} color={theme.bad} />
      <T accessibilityRole="alert" as="small" style={styles.fill}>
        {children}
      </T>
      {action && onPress ? (
        <Press accessibilityLabel={action} hitSlop={10} onPress={onPress}>
          <T as="small" style={{ fontWeight: '500', color: theme.bad }}>{action}</T>
        </Press>
      ) : null}
    </Arrive>
  );
}

/** The time, again every `every` milliseconds while `on`. */
export function useNow(every: number, on = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every, on]);
  return now;
}

/** `setTimeout` that forgets everything when the component goes, or when `clear` is called. */
export function useLater() {
  const ids = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = useCallback(() => {
    ids.current.forEach(clearTimeout);
    ids.current = [];
  }, []);
  useEffect(() => clear, [clear]);
  const later = useCallback((ms: number, run: () => void) => void ids.current.push(setTimeout(run, ms)), []);
  return { later, clear };
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Runs what an app was asked for, such as copying a text. False when it said so or threw. */
export async function worked(run: () => unknown): Promise<boolean> {
  try {
    return (await run()) !== false;
  } catch {
    return false;
  }
}

export const listOf = (names: string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export const styles = StyleSheet.create({
  card: { width: '100%', borderRadius: R.card, borderCurve: 'continuous', borderWidth: 1, overflow: 'hidden' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fill: { flex: 1, minWidth: 0 },
  btn: { height: 44, borderRadius: R.key, borderCurve: 'continuous', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  inBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  key: { borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  pick: { padding: 3, borderCurve: 'continuous' },
  thumb: { position: 'absolute', top: 0, bottom: 0, left: 0, borderCurve: 'continuous', boxShadow: '0px 1px 3px rgba(16,18,24,0.16)' },
  choice: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  reach: { height: 44, justifyContent: 'center', borderRadius: 14 },
  toggle: { width: 46, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', boxShadow: '0px 1px 3px rgba(0,0,0,0.2)' },
  trouble: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: R.key, paddingHorizontal: 14, paddingVertical: 11 },
});
