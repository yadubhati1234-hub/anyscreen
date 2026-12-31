import { type ReactNode, useEffect, useState } from 'react';
import { type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';

import { Overlay, springs, useTheme } from '../../foundation';
import { Blob } from './Blob';
import { ballOf, DOT, faceOf, TALL } from './liquid';
import { useTug } from './useTug';

export type BadgeProps = {
  /** How many. At 0 there is no badge. */
  count?: number;
  /** Above this it says "99+". */
  max?: number;
  /** Something is new, without saying how many. A `count` above 0 comes first. */
  dot?: boolean;
  /** `solid` for what waits for an answer, `quiet` for what can wait, such as a muted conversation. */
  tone?: 'solid' | 'quiet';
  /** What a screen reader says for it, for example "3 unread messages". */
  label: string;
  /** Makes it possible to pull the badge off. Set the count to 0 here, or the badge grows back. */
  onClear?: () => void;
  /** The name of that action for a screen reader. */
  clearLabel?: string;
  /** How far the badge sits in from the corner. About 4 for a square icon, 7 for a round photo, below 0 beside a word. */
  inset?: number;
  /** The colour behind the child, which shows in the ring round the badge. The page, unless you say otherwise. */
  behind?: string;
  haptics?: boolean;
  /** What it sits on the corner of. Without it, the badge stands by itself, for example at the end of a row. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A drop on the corner of something. It can be pulled off on a neck that gives way. */
export function Badge({
  count = 0,
  max = 99,
  dot = false,
  tone = 'solid',
  label,
  onClear,
  clearLabel = 'Clear',
  inset = 4,
  behind,
  haptics = true,
  children,
  style,
}: BadgeProps) {
  const theme = useTheme();
  const window = useWindowDimensions();
  const shown = count > 0 ? 'count' : dot ? 'dot' : 'none';
  // On its way out it goes on saying what it said.
  const [last, setLast] = useState({ shown, count });
  if (shown !== 'none' && (last.shown !== shown || last.count !== count)) setLast({ shown, count });
  const face = last.shown === 'count' ? { ...faceOf(last.count, max), value: last.count } : null;
  const target = { width: face?.width ?? DOT, height: face ? TALL : DOT };

  const width = useSharedValue(target.width);
  const height = useSharedValue(target.height);
  const ball = useDerivedValue(() => ballOf(width.value, height.value));
  /** A badge that is there from the start doesn't make an entrance. */
  const grown = useSharedValue(shown === 'none' ? 0 : 1);
  const tug = useTug({ enabled: !!onClear && shown !== 'none', haptics, ball, grown, onOff: () => onClear?.() });
  const { aloft, gone } = tug;

  useEffect(() => {
    width.value = withSpring(target.width, springs.pop);
    height.value = withSpring(target.height, springs.pop);
  }, [target.width, target.height, width, height]);
  useEffect(() => {
    // A burst leaves nothing that could shrink away.
    if (gone) return;
    grown.value = shown === 'none' ? withSpring(0, springs.snap) : withSpring(1, springs.pop);
  }, [shown, gone, grown]);

  const on = children !== undefined;
  // The round end stays on the corner, whether it is a dot or has two more figures to its right.
  const room = useAnimatedStyle(() => ({
    width: width.value,
    height: height.value,
    marginLeft: on ? -inset - height.value / 2 : 0,
    marginTop: on ? inset - height.value / 2 : 0,
  }));
  const root = on ? { x: -7, y: 7 } : { x: 0, y: 0 };
  const shared = { tug, grown, root, width, height, face, tone };

  const badge = (
    <GestureDetector gesture={tug.pan}>
      <Animated.View
        ref={tug.home}
        collapsable={false}
        accessible={shown !== 'none'}
        aria-hidden={shown === 'none'}
        accessibilityLabel={label}
        accessibilityActions={onClear ? [{ name: 'activate', label: clearLabel }] : undefined}
        onAccessibilityAction={onClear ? tug.pop : undefined}
        pointerEvents={onClear && shown !== 'none' ? 'auto' : 'none'}
        style={[styles.badge, on ? styles.corner : style, room]}
      >
        <View style={styles.middle}>
          <Blob {...shared} canvas={CANVAS} at={MIDDLE} cut={on ? (behind ?? theme.ground) : undefined} />
        </View>
      </Animated.View>
    </GestureDetector>
  );
  return (
    <>
      {on ? (
        <View style={[styles.root, style]}>
          {children}
          {badge}
        </View>
      ) : (
        badge
      )}
      {aloft ? (
        <Overlay>
          <Blob
            {...shared}
            canvas={{ width: window.width, height: window.height }}
            at={{ x: aloft.x + aloft.width / 2, y: aloft.y + aloft.height / 2 }}
          />
        </Overlay>
      ) : null}
    </>
  );
}

/** Room for the first moment of a pull, before it is drawn over the whole app. */
const CANVAS = { width: 120, height: 120 };
const MIDDLE = { x: 60, y: 60 };

const styles = StyleSheet.create({
  root: { alignSelf: 'flex-start' },
  corner: { position: 'absolute', left: '100%', top: 0 },
  badge: { alignItems: 'center', justifyContent: 'center' },
  middle: { ...CANVAS, flexShrink: 0 },
});
