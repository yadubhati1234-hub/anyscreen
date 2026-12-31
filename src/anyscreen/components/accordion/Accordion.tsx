import { Children, type ReactNode, useMemo, useState } from 'react';
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import type Animated from 'react-native-reanimated';
import { type AnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';

import { useTheme } from '../../foundation';
import { GroupContext, PlaceContext } from './group';
import { Item } from './Item';
import { toggled } from './open';

export type AccordionProps = {
  /** `Accordion.Item`s. */
  children: ReactNode;
  /** Opening one closes the one that was open. */
  single?: boolean;
  /** What is open at first: the number of an item, counted from 0, or several. */
  initial?: number | number[];
  /**
   * The `useAnimatedRef` of the scroll view it is in. With it, a question stays under the finger that tapped it when an
   * answer above it closes, because the page is scrolled by as much as the answer gave up.
   */
  scroll?: Pick<AnimatedRef, 'observe'>;
  /** What is open now, by number. */
  onChange?: (open: number[]) => void;
  style?: StyleProp<ViewStyle>;
};

function Questions({ children, single = false, initial = [], scroll: given, onChange, style }: AccordionProps) {
  const theme = useTheme();
  // The type of an animated ref names its component exactly, and the scroll views of React Native, Reanimated and Gesture
  // Handler are three. All of them scroll, so any animated ref is taken.
  const scroll = given as AnimatedRef<Animated.ScrollView> | undefined;
  const [open, setOpen] = useState(() => [initial].flat());
  const offset = useScrollOffset(scroll ?? null);
  const at = useSharedValue(0);
  const tapped = useSharedValue(-1);

  const group = useMemo(
    () => ({
      open,
      page: { scroll, at, tapped },
      tap: (item: number) => {
        at.value = offset.value;
        tapped.value = item;
        const next = toggled(open, item, single);
        setOpen(next);
        onChange?.(next);
      },
    }),
    [open, single, onChange, scroll, at, tapped, offset],
  );
  return (
    <GroupContext value={group}>
      <View style={[NO_ANCHOR, style]}>
        {Children.toArray(children).map((item, i) => (
          <PlaceContext key={i} value={i}>
            {item}
          </PlaceContext>
        ))}
        <View style={[styles.line, { backgroundColor: theme.line }]} />
      </View>
    </GroupContext>
  );
}

/** Questions that open their answers underneath, without moving themselves. */
export const Accordion = Object.assign(Questions, { Item });

// Browsers try to hold the page still in their own way, a frame late.
const NO_ANCHOR = (Platform.OS === 'web' ? { overflowAnchor: 'none' } : null) as ViewStyle | null;

const styles = StyleSheet.create({ line: { height: StyleSheet.hairlineWidth } });
