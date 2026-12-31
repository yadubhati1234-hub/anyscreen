import { type ReactNode, useContext, useEffect, useId, useRef } from 'react';
import { type HostInstance, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { alpha, Icon, type IconName, mouse, type, useTheme } from '../../foundation';
import { Spinner } from '../../foundation/kit';
import { First } from './Folding';
import { clear } from './spots';
import { follow, HighlightContext, letGo } from './useHighlight';

export type SettingsRowProps = {
  label: string;
  /** A second, quieter line. */
  detail?: string;
  /** What it is set to, at the other end. */
  value?: string;
  /** One of our icons by name, or your own drawing. */
  icon?: IconName | ((mark: { size: number; color: string }) => ReactNode);
  /** For a row that opens a page or does something. Leave it out when there is a control in `trailing`. */
  onPress?: () => void;
  /** A `Switch`, a `Stepper`, or anything else. Give the control the same `label` as the row. */
  trailing?: ReactNode;
  /** The arrow of a row that opens a page. On by default when there is an `onPress`. */
  chevron?: boolean;
  disabled?: boolean;
  /** Drawn at the start instead of an icon, such as a picture. */
  lead?: ReactNode;
  /** `main` for something to do in the theme's colour, `bad` for what can't be undone. */
  tone?: 'main' | 'bad';
  /** What was pressed is still being done. */
  busy?: boolean;
  /** Makes it one of several to choose from. The chosen one has a tick. */
  picked?: boolean;
};

export function Row({ label, detail, value, icon, lead, tone, busy = false, picked, onPress, trailing, chevron = !!onPress && !trailing && !tone && picked === undefined, disabled = false }: SettingsRowProps) {
  const theme = useTheme();
  const first = useContext(First);
  const highlight = useContext(HighlightContext);
  if (!highlight) throw new Error('Anyscreen: a SettingsList.Row has to be inside a SettingsList.');
  const { track, haptics, add, over, down, up, hold, taken, release } = highlight;
  const { top, bottom, seen, spots } = track;
  const id = useId();
  const view = useRef<HostInstance>(null);
  const live = !!onPress && !disabled && !busy;

  const latest = useRef(onPress);
  useEffect(() => {
    latest.current = onPress;
  });
  useEffect(() => add(id, { view, press: live ? () => latest.current?.() : undefined }), [live, add, id]);

  const slide = usePanGesture({
    // Lets a browser scroll the page from a row.
    // @ts-expect-error Missing from the types.
    touchAction: 'pan-y',
    enabled: live,
    activateAfterLongPress: HOLD,
    onActivate: () => scheduleOnRN(hold),
    onUpdate: (e) => follow(track, id, e.y, haptics),
    onDeactivate: (e) => {
      const row = letGo(track);
      scheduleOnRN(release, e.canceled ? null : row);
    },
  });

  const between = useSharedValue(first ? 0 : 1);
  useEffect(() => {
    between.value = withTiming(first ? 0 : 1, { duration: 200 });
  }, [first, between]);
  const line = useAnimatedStyle(() => {
    // The highlight has edges of its own. Next to them a hairline would be a second one.
    const y = spots.value.find((one) => one.id === id)?.top;
    const shown = y === undefined ? 1 : 1 - seen.value * (1 - clear(y, top.value, bottom.value));
    return { opacity: between.value * shown };
  });

  const colour = disabled ? theme.faint : tone === 'bad' ? theme.bad : tone ? theme.tint : theme.ink;
  const mark = disabled ? theme.faint : tone === 'bad' ? theme.bad : theme.tint;
  const alone = !!trailing && !onPress;
  const inside = (
    <>
      {lead ? (
        <View style={styles.icon}>{lead}</View>
      ) : icon ? (
        <View style={styles.icon}>
          <View style={[styles.square, { backgroundColor: disabled ? theme.well : tone === 'bad' ? alpha(theme.bad, theme.dark ? 0.16 : 0.08) : theme.wash }]}>
            {typeof icon === 'function' ? icon({ size: 19, color: mark }) : <Icon name={icon} size={19} color={mark} />}
          </View>
        </View>
      ) : null}
      <View style={styles.rest}>
        <Animated.View pointerEvents="none" style={[styles.line, { backgroundColor: theme.line }, line]} />
        <View style={styles.words}>
          {/* A control in the row says the name itself, so it isn't said twice. */}
          <Text
            aria-hidden={alone}
            accessibilityElementsHidden={alone}
            importantForAccessibility={alone ? 'no' : 'auto'}
            style={[type.body, styles.label, { color: colour }]}
          >
            {label}
          </Text>
          {detail ? <Text style={[type.small, styles.detail, { color: disabled ? theme.faint : theme.quiet }]}>{detail}</Text> : null}
        </View>
        {value ? <Text style={[type.body, styles.value, { color: disabled ? theme.faint : theme.quiet }]}>{value}</Text> : null}
        {trailing}
        {busy ? <Spinner size={18} color={mark} /> : picked ? <Icon name="check" size={20} weight={2.4} color={theme.tint} /> : null}
        {chevron ? <Chevron color={theme.faint} /> : null}
      </View>
    </>
  );

  if (!onPress) {
    return (
      <View
        ref={view}
        collapsable={false}
        accessible={!trailing}
        accessibilityLabel={trailing ? undefined : value ? `${label}, ${value}` : label}
        style={styles.row}
      >
        {inside}
      </View>
    );
  }
  return (
    <GestureDetector gesture={slide}>
      <Pressable
        ref={view}
        accessibilityRole={picked === undefined ? 'button' : 'radio'}
        aria-checked={picked}
        aria-busy={busy}
        accessibilityLabel={value ? `${label}, ${value}` : label}
        accessibilityHint={detail}
        accessibilityState={{ disabled }}
        aria-disabled={disabled}
        disabled={disabled || busy}
        {...(mouse && live ? { onPointerEnter: () => over(id), onPointerLeave: () => over(null) } : null)}
        onPressIn={() => down(id)}
        onPressOut={up}
        onPress={() => {
          // Held and slid, the list decides which row it was.
          if (!taken()) onPress();
        }}
        style={styles.row}
      >
        {inside}
      </Pressable>
    </GestureDetector>
  );
}

function Chevron({ color }: { color: string }) {
  return (
    <Svg width={8} height={14} viewBox="0 0 8 14" style={I18nManager.isRTL ? styles.mirrored : null}>
      <Path d="M1 1l6 6-6 6" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Milliseconds before a finger that stays on a row takes hold of the highlight. Until then it can still scroll. */
const HOLD = 180;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', minHeight: 56 },
  icon: { justifyContent: 'center', marginEnd: 13 },
  square: { width: 34, height: 34, borderRadius: 10, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  rest: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  line: { position: 'absolute', top: 0, start: 0, end: 0, height: StyleSheet.hairlineWidth },
  words: { flex: 1 },
  label: { lineHeight: 23 },
  detail: { marginTop: 1, lineHeight: 20 },
  value: { flexShrink: 1, maxWidth: '58%', lineHeight: 23, textAlign: I18nManager.isRTL ? 'left' : 'right' },
  mirrored: { transform: [{ scaleX: -1 }] },
});
