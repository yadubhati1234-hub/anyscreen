import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type HostInstance, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { between, type Box, buzz, clamp, cover, fling, mix, progress, project, resist, shadows, spring, springs, type Theme, ThemeScope, type, useBack, useInsets, useRoom, useTheme } from '../../foundation';
import { Button } from '../button';
import { GAP, inOrder, sideBySide } from './arrange';
import { Danger } from './Danger';
import type { DialogAction } from './Dialog';
import { focus } from './focus';

type CardProps = {
  open: boolean;
  title?: string;
  body?: string;
  label: string;
  actions: DialogAction[];
  /** Where it comes from, in the coordinates of the overlay. */
  from: Box | null;
  depth: SharedValue<number> | null;
  sticky?: boolean;
  haptics?: boolean;
  children?: ReactNode;
  onClose: () => void;
  /** It is out of sight. */
  onGone: () => void;
};

export function Card({ open, title, body, label, actions, from, depth, sticky = false, haptics = true, children, onClose, onGone }: CardProps) {
  const theme = useTheme();
  const lifted = useMemo(() => liftedOf(theme), [theme]);
  const insets = useInsets();
  const { width: screen, fontScale } = useRoom(true);
  const [box, setBox] = useState<Box | null>(null);
  const [room, setRoom] = useState({ inner: 0, outer: 0 });
  const [waiting, setWaiting] = useState(false);
  const heading = useRef<HostInstance>(null);

  /** 0 inside the control it came from, 1 open. */
  const shown = useSharedValue(0);
  /** How far it is pulled down. */
  const pull = useSharedValue(0);
  const start = useSharedValue(0);
  const past = useSharedValue(false);
  const loose = useSharedValue(0);
  const struck = useSharedValue(0);

  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  const leave = () => gone.current();

  const ready = box !== null;
  useEffect(() => {
    if (!ready) return;
    if (open) {
      shown.value = withSpring(1, springs.sheet);
      pull.value = withSpring(0, springs.sheet);
      loose.value = withSpring(0, springs.snap);
      focus(heading.current);
    } else {
      shown.value = withSpring(0, BACK, (finished) => {
        if (finished) scheduleOnRN(leave);
      });
      pull.value = withSpring(0, BACK);
    }
  }, [open, ready]);

  useAnimatedReaction(
    () => shown.value * (1 - 0.5 * progress(pull.value, 0, 300)),
    (now) => {
      if (depth) depth.value = now;
    },
    [depth],
  );

  const poke = () => {
    pull.value = fling(0, { ...springs.pop, velocity: 420 });
  };
  const dismiss = () => {
    if (!open) return;
    if (sticky || waiting) poke();
    else onClose();
  };
  useBack(open, dismiss);

  const held = sticky || waiting;
  const pan = usePanGesture({
    enabled: open,
    activeOffsetY: [-8, 8],
    failOffsetX: [-20, 20],
    onActivate: () => {
      cancelAnimation(pull);
      start.value = pull.value;
      past.value = false;
    },
    onUpdate: (e) => {
      const y = start.value + e.translationY;
      pull.value = held ? resist(y, 64) : y > 0 ? y : resist(y, 40);
      const now = !held && y + project(e.velocityY, 0.99) > FAR;
      if (now === past.value) return;
      past.value = now;
      loose.value = withSpring(now ? 1 : 0, springs.snap);
      if (haptics) buzz('notch');
    },
    onDeactivate: (e) => {
      const velocity = e.canceled ? 0 : e.velocityY;
      if (past.value && !e.canceled) {
        scheduleOnRN(onClose);
        return;
      }
      loose.value = withSpring(0, springs.snap);
      pull.value = fling(0, { ...springs.settle, velocity: held ? velocity * 0.3 : velocity });
    },
  });

  const width = Math.min(screen - 2 * SIDE, WIDEST);
  // Without a control to come out of, it rises from just below its own place.
  const source = from ?? (box ? { x: box.x + box.width * 0.04, y: box.y + box.height * 0.04 + 28, width: box.width * 0.92, height: box.height * 0.92 } : null);
  const away = {
    x: source && box ? source.x + source.width / 2 - box.x - box.width / 2 : 0,
    y: source && box ? source.y + source.height / 2 - box.y - box.height / 2 : 0,
    wide: source && box ? source.width / box.width : 1,
    high: source && box ? source.height / box.height : 1,
  };
  const plate = useAnimatedStyle(() => {
    const t = shown.value;
    const small = 1 - 0.03 * loose.value;
    // Held fast, the card stretches: its upper edge goes along less than the lower one.
    const stretch = held ? pull.value * 0.55 : 0;
    const high = box ? 1 + stretch / box.height : 1;
    return {
      opacity: progress(t, 0, 0.14),
      transform: [
        { translateX: mix(away.x, 0, t) },
        { translateY: mix(away.y, 0, t) + pull.value - stretch / 2 },
        { scaleX: mix(away.wide, 1, t) * small },
        { scaleY: mix(away.high, 1, t) * small * high },
      ],
    };
  });
  const inside = useAnimatedStyle(() => {
    const t = shown.value;
    return {
      opacity: progress(t, 0.14, 0.6),
      transform: [
        { translateX: mix(away.x, 0, t) },
        { translateY: mix(away.y, 0, t) + pull.value },
        { scale: mix(Math.max(away.wide, 0.3), 1, t) * (1 - 0.03 * loose.value) },
      ],
    };
  });
  const dimmed = useAnimatedStyle(() => ({ opacity: clamp(shown.value, 0, 1) * (1 - 0.5 * progress(pull.value, 0, 300)) }));
  const yielding = useAnimatedStyle(() => ({ opacity: 1 - 0.75 * struck.value }));

  const row = sideBySide(actions.map((a) => a.label), width - 2 * EDGE, fontScale);
  const run = (action: DialogAction) => {
    if (waiting) return;
    const result = action.onPress?.();
    if (!(result instanceof Promise)) {
      onClose();
      return;
    }
    setWaiting(true);
    const over = (worked: boolean) => {
      setWaiting(false);
      // Long enough to see the tick being drawn.
      if (worked) setTimeout(onClose, action.kind === 'danger' ? 0 : 640);
    };
    result.then((answer) => over(answer !== false), () => over(false));
    return result;
  };

  return (
    <View style={StyleSheet.absoluteFill} onAccessibilityEscape={dismiss}>
      <Animated.View style={[cover, { backgroundColor: theme.scrim }, dimmed]}>
        <Pressable accessible={false} tabIndex={-1} importantForAccessibility="no" onPress={dismiss} style={styles.fill} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={[styles.place, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, paddingLeft: insets.left, paddingRight: insets.right }]}
      >
        {/* Low on the screen, where the thumb is, and so that what it's about can still be seen above it. */}
        <View pointerEvents="none" style={styles.above} />
        <GestureDetector gesture={pan}>
          <View
            role="alertdialog"
            aria-label={label}
            pointerEvents={open ? 'auto' : 'none'}
            onLayout={(e) => setBox(e.nativeEvent.layout)}
            style={[styles.card, { width, opacity: ready ? 1 : 0 }]}
          >
            <Animated.View style={[styles.plate, { backgroundColor: theme.raised, boxShadow: theme.dark ? RIM : shadows.raised }, plate]} />
            <Animated.View style={[styles.inside, inside]}>
              <ThemeScope theme={lifted}>
                <ScrollView
                  style={styles.words}
                  contentContainerStyle={styles.text}
                  scrollEnabled={room.inner > room.outer + 1}
                  onContentSizeChange={(_, inner) => setRoom((r) => ({ ...r, inner }))}
                  onLayout={(e) => {
                    const outer = e.nativeEvent.layout.height;
                    setRoom((r) => ({ ...r, outer }));
                  }}
                >
                  {title ? (
                    <View ref={heading} accessible accessibilityRole="header" tabIndex={-1} accessibilityLabel={title} style={styles.heading}>
                      <Text maxFontSizeMultiplier={1.6} style={[styles.title, { color: theme.ink }]}>
                        {title}
                      </Text>
                    </View>
                  ) : null}
                  {body ? <Text style={[type.body, styles.body, { color: theme.quiet }]}>{body}</Text> : null}
                  {children}
                </ScrollView>
                <View style={[styles.actions, row ? styles.row : null]}>
                  {inOrder(actions, row).map((action) => {
                    const side = row ? styles.half : null;
                    if (action.kind === 'danger') {
                      return <Danger key={action.label} label={action.label} disabled={waiting} struck={struck} style={side} onPress={() => run(action)} />;
                    }
                    return (
                      <Animated.View key={action.label} style={[side, action.kind === 'main' ? yielding : null]}>
                        <Button wide kind={action.kind ?? 'quiet'} label={action.label} haptics={haptics} onPress={() => run(action)} />
                      </Animated.View>
                    );
                  })}
                </View>
              </ThemeScope>
            </Animated.View>
          </View>
        </GestureDetector>
        <View pointerEvents="none" style={styles.below} />
      </KeyboardAvoidingView>
    </View>
  );
}

const SIDE = 20;
const WIDEST = 400;
/** The gap between the actions and the card's edge. The card's radius is this and theirs together. */
const EDGE = 12;
const RADIUS = 32;
/** From here on, letting go puts it away. */
const FAR = 90;
/** Going back is quicker than coming, and lands without a bounce, because the control it goes into doesn't move. */
const BACK = { ...spring(0.32, 1), energyThreshold: 1e-5 };
/** A dark card is nearly as light as a dark well, so what lies on it has to be lighter still. */
const liftedOf = ({ dark, press, faint }: Theme) => (dark ? { well: press, press: between(press, faint, 0.28) } : undefined);
const RIM = 'inset 0px 1px 0px rgba(255,255,255,0.2), inset 0px 0px 0px 0.5px rgba(255,255,255,0.14), 0px 24px 60px rgba(0,0,0,0.6)';

const styles = StyleSheet.create({
  fill: { flex: 1 },
  place: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  above: { flexGrow: 3 },
  below: { flexGrow: 1 },
  card: { flexShrink: 1 },
  plate: { ...StyleSheet.absoluteFill, borderRadius: RADIUS, borderCurve: 'continuous' },
  inside: { flexShrink: 1, padding: EDGE },
  words: { flexGrow: 0, flexShrink: 1 },
  text: { padding: 14, paddingTop: 18, paddingBottom: 26 },
  heading: { outlineStyle: 'none' as never },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '600', letterSpacing: -0.7 },
  body: { marginTop: 10, lineHeight: 24 },
  actions: { gap: GAP },
  row: { flexDirection: 'row' },
  half: { flex: 1 },
});
