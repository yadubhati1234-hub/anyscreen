import { useEffect, useRef, useState } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, type IconName, isDark, Overlay, play, readableOn, spring, springs, type, useBack, useHoverOn, useInsets, useRoom, useTheme } from '../../foundation';
import { rowAt } from './rows';

export type SheetAction = {
  label: string;
  /** A second line, for what the label can't say. */
  note?: string;
  icon?: IconName;
  /** Can't be undone. It stands apart from the others, at the end. */
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export type ActionSheetProps = {
  open: boolean;
  onClose: () => void;
  /** What the actions are about: the name of the photo, of the track. */
  title?: string;
  /** The thing itself, small, before its name. */
  picture?: ImageSourcePropType;
  /** A second line under the title. */
  detail?: string;
  actions: readonly SheetAction[];
  cancel?: string;
  haptics?: boolean;
};

const UP = spring(0.44, 0.86);
const ROW = 60;
const GAP = 10;
/** The mark lies this far inside a row. */
const IN = 5;

/** What can be done with a thing, from below, where the thumb is. Slide over the rows and let go on one, or tap it. */
export function ActionSheet(props: ActionSheetProps) {
  const [there, setThere] = useState(props.open);
  if (props.open && !there) setThere(true);
  return there ? (
    <Overlay modal={props.open}>
      <Sheet {...props} onGone={() => setThere(false)} />
    </Overlay>
  ) : null;
}

function Sheet({ open, onClose, title, picture, detail, actions, cancel = 'Cancel', haptics = true, onGone }: ActionSheetProps & { onGone: () => void }) {
  const theme = useTheme();
  const insets = useInsets();
  const still = useReducedMotion();
  const { width } = useRoom(true);
  const hidden = theme.dark && isDark(theme.gloss);
  const [solid, onSolid] = hidden ? [theme.slab, theme.onSlab] : [theme.gloss, theme.onGloss];
  const onBad = readableOn(theme.bad);

  const calm = actions.filter((a) => !a.danger);
  const grave = actions.filter((a) => a.danger);
  const rows = [...calm, ...grave];
  const head = title ? (picture || detail ? 76 : 50) : 0;
  // Three blocks at most: what is harmless, what isn't, and the way out.
  const tops = rows.map((a, i) => head + i * ROW + (a.danger ? GAP : 0));
  const out = head + rows.length * ROW + (grave.length ? GAP : 0) + GAP;
  const all = [...tops, out];
  const height = out + ROW + insets.bottom + 12;

  const up = useSharedValue(0);
  const pull = useSharedValue(0);
  useEffect(() => {
    if (open) up.value = still ? 1 : withSpring(1, UP);
    else up.value = withTiming(0, { duration: 190 }, (over) => {
      if (over) scheduleOnRN(onGone);
    });
    // Only of interest when it goes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, still, up]);
  useBack(open, onClose);

  /** The mark goes with the finger from row to row. */
  const y = useSharedValue(0);
  const lit = useSharedValue(0);
  const last = useRef(-1);
  const touch = (i: number) => {
    const row = i >= 0 && !rows[i]?.disabled ? i : -1;
    if (row === last.current) return;
    if (row >= 0) {
      const from = last.current;
      y.value = from < 0 ? all[row] : withSpring(all[row], springs.snap);
      lit.value = withTiming(1, { duration: 60 });
      if (haptics && from >= 0) play('tick');
    } else lit.value = withTiming(0, { duration: 140 });
    last.current = row;
  };
  const choose = (i = last.current) => {
    touch(-1);
    if (i < 0) return;
    if (i === rows.length) onClose();
    else if (!rows[i].disabled) {
      if (haptics) play('confirm');
      onClose();
      rows[i].onPress();
    }
  };
  const release = () => choose();
  // A mouse has the mark under it before it is pressed.
  const { at: near, hover } = useHoverOn((_, at) => rowAt(all, ROW, at));
  useAnimatedReaction(
    () => near.value,
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(touch, now);
    },
  );
  const slide = usePanGesture({
    enabled: open,
    minDistance: 0,
    onBegin: (e) => scheduleOnRN(touch, rowAt(all, ROW, e.y)),
    onUpdate: (e) => {
      const i = rowAt(all, ROW, e.y);
      const past = Math.max(0, e.y - (height - insets.bottom - 12));
      pull.value = past;
      scheduleOnRN(touch, past > 0 ? -1 : i);
    },
    onDeactivate: (e) => {
      // Pulled off the lower edge, it goes.
      if (e.velocityY > 900 || pull.value > 40) {
        scheduleOnRN(touch, -1);
        scheduleOnRN(onClose);
      } else scheduleOnRN(release);
    },
    onFinalize: (e) => {
      pull.value = withSpring(0, springs.settle);
      if (e.canceled) scheduleOnRN(touch, -1);
    },
  });

  const scrim = useAnimatedStyle(() => ({ opacity: Math.min(1, up.value) * 0.5 }));
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * (height + 20) + pull.value * 0.5 }] }));
  const mark = useAnimatedStyle(() => {
    const red = grave.length > 0 && y.value > tops[calm.length] - ROW / 2 && y.value < out - ROW / 2;
    return { opacity: lit.value, backgroundColor: red ? theme.bad : solid, transform: [{ translateY: y.value + IN }] };
  });
  // The rows lie on the mark a second time, in its own colour, and stay where they are while it moves.
  const under = useAnimatedStyle(() => ({ transform: [{ translateY: -y.value }] }));
  const words = (a: SheetAction, ink: string, note: string, sign = ink) => (
    <>
      <View style={styles.words}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.label, { color: ink }]}>{a.label}</Text>
        {a.note ? <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.caption, { color: note }]}>{a.note}</Text> : null}
      </View>
      {a.icon ? <Icon name={a.icon} size={22} weight={1.9} color={sign} /> : null}
    </>
  );
  const way = (color: string) => <Text maxFontSizeMultiplier={1.3} style={[type.label, { color }]}>{cancel}</Text>;
  const block = (from: number, count: number, colour: string) => (
    <View key={from} style={[styles.block, { top: from, height: count * ROW, backgroundColor: colour }]} />
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.dark ? '#000' : theme.ink }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel={cancel} onPress={onClose} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <GestureDetector gesture={slide}>
        <Animated.View accessibilityViewIsModal {...hover} style={[styles.sheet, { width: Math.min(width - 16, 480), height, marginLeft: (insets.left - insets.right) / 2 - Math.min(width - 16, 480) / 2 }, body]}>
          <View style={[styles.block, { top: 0, height: head + calm.length * ROW, backgroundColor: theme.raised }]} />
          {grave.length ? block(head + calm.length * ROW + GAP, grave.length, theme.raised) : null}
          {block(out, 1, theme.raised)}
          {title && (picture || detail) ? (
            <View accessible accessibilityRole="header" accessibilityLabel={detail ? `${title}, ${detail}` : title} style={[styles.about, { height: head, borderBottomColor: theme.line }]}>
              {picture ? <Image source={picture} style={styles.picture} /> : null}
              <View style={styles.words}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.label, { color: theme.ink }]}>{title}</Text>
                {detail ? <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.small, { color: theme.quiet }]}>{detail}</Text> : null}
              </View>
            </View>
          ) : title ? <Text numberOfLines={1} style={[type.small, styles.title, { color: theme.quiet }]}>{title}</Text> : null}
          {rows.map((a, i) => (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              accessibilityLabel={a.note ? `${a.label}, ${a.note}` : a.label}
              accessibilityState={{ disabled: !!a.disabled }}
              disabled={a.disabled}
              // A finger is read by the pan. This is for screen readers.
              onAccessibilityTap={() => choose(i)}
              style={[styles.row, { top: tops[i], height: ROW }]}
            >
              {words(a, a.disabled ? theme.faint : a.danger ? theme.bad : theme.ink, theme.quiet, a.disabled ? theme.faint : a.danger ? theme.bad : theme.tint)}
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel={cancel} onAccessibilityTap={onClose} style={[styles.row, styles.out, { top: out, height: ROW }]}>
            {way(theme.ink)}
          </Pressable>
          <Animated.View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.mark, mark]}>
            <Animated.View style={[styles.under, under]}>
              {rows.map((a, i) => (
                <View key={a.label} style={[styles.row, { top: tops[i], height: ROW }]}>{words(a, a.danger ? onBad : onSolid, a.danger ? onBad : onSolid)}</View>
              ))}
              <View style={[styles.row, styles.out, { top: out, height: ROW }]}>{way(onSolid)}</View>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: '50%', bottom: 0, userSelect: 'none' },
  block: { position: 'absolute', left: 0, right: 0, borderRadius: 24, borderCurve: 'continuous' },
  about: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', alignItems: 'center', gap: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  picture: { width: 48, height: 48, borderRadius: 13 },
  title: { position: 'absolute', left: 20, right: 20, top: 18 },
  mark: { position: 'absolute', left: IN, right: IN, top: 0, height: ROW - 2 * IN, borderRadius: 19, borderCurve: 'continuous', overflow: 'hidden' },
  under: { position: 'absolute', left: -IN, right: -IN, top: -IN, bottom: -IN },
  row: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  words: { flex: 1 },
  out: { justifyContent: 'center' },
});
