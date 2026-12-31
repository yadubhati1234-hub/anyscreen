import { Children, type ReactNode, useRef } from 'react';
import { type HostInstance, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { alpha, between, shadows, springs, ThemeScope, type, useTheme } from '../../foundation';
import { Folding } from './Folding';
import { Row } from './Row';
import { HighlightContext, useHighlight } from './useHighlight';

export type SettingsListProps = {
  /** `SettingsList.Group`s. */
  children: ReactNode;
  haptics?: boolean;
  style?: StyleProp<ViewStyle>;
};

function List({ children, haptics = true, style }: SettingsListProps) {
  const theme = useTheme();
  const root = useRef<HostInstance>(null);
  const highlight = useHighlight(root, haptics);
  const { top, bottom, seen } = highlight.track;
  const shape = useAnimatedStyle(() => ({
    opacity: seen.value,
    height: Math.max(0, bottom.value - top.value),
    transform: [{ translateY: top.value }],
  }));
  return (
    <HighlightContext value={highlight}>
      <View ref={root} collapsable={false} style={[styles.list, style]}>
        {children}
        {/* On top of the cards, and too thin to touch what is written on them. */}
        <Animated.View pointerEvents="none" style={[styles.highlight, { backgroundColor: alpha(theme.ink, theme.dark ? 0.09 : 0.06) }, shape]} />
      </View>
    </HighlightContext>
  );
}

export type SettingsGroupProps = {
  title?: string;
  /** Under the rows: what they do, if their names can't say it. */
  footer?: string;
  /** Rows. One that is added or taken away opens or closes its own space. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

function Group({ title, footer, children, style }: SettingsGroupProps) {
  const theme = useTheme();
  const empty = Children.toArray(children).length === 0;
  // Without rows nothing of the card stays, not even its padding. It closes along with the last row.
  const pad = useAnimatedStyle(() => ({ paddingVertical: withSpring(empty ? 0 : 4, springs.sheet) }), [empty]);
  return (
    <View style={style}>
      {title ? (
        <Text accessibilityRole="header" style={[type.heading, styles.title, { color: theme.ink }]}>
          {title}
        </Text>
      ) : null}
      <Animated.View style={[styles.card, { backgroundColor: theme.raised, boxShadow: theme.dark || empty ? undefined : shadows.card }, pad]}>
        <ThemeScope theme={theme.dark ? { ground: theme.raised, well: between(theme.raised, theme.ink, 0.12) } : { ground: theme.raised }}>
          <Folding>{children}</Folding>
        </ThemeScope>
      </Animated.View>
      {footer ? <Text style={[type.small, styles.footer, { color: theme.quiet }]}>{footer}</Text> : null}
    </View>
  );
}

/** Settings in groups, with one highlight for all of them that goes from row to row with the finger. */
export const SettingsList = Object.assign(List, { Group, Row });

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, gap: 26, userSelect: 'none' },
  // As far outside the text as its corners are round.
  highlight: { position: 'absolute', top: 0, left: 22, right: 22, borderRadius: 14, borderCurve: 'continuous' },
  card: { paddingHorizontal: 16, borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden' },
  title: { marginBottom: 10, marginHorizontal: 6 },
  footer: { marginTop: 10, marginHorizontal: 16, lineHeight: 20 },
});
