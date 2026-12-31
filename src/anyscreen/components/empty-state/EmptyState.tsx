import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { type, useTheme } from '../../foundation';

export type EmptyStateProps = {
  /** What there isn't, in a few words. */
  title: string;
  /** Why, and what would change it. */
  body?: string;
  /** Usually one `Button`. */
  action?: ReactNode;
  /** `<Art.Box />`, `<Art.Lens />`, `<Art.Cable />`, or something of your own. It gets the whole width. */
  art?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A page or a list with nothing in it, and what to do about that. */
export function EmptyState({ title, body, action, art, style }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={style}>
      {art ? (
        <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants" style={styles.art}>
          {art}
        </View>
      ) : null}
      <View style={styles.words}>
        <Text accessibilityRole="header" style={[type.title, styles.title, { color: theme.ink }]}>
          {title}
        </Text>
        {body ? <Text style={[type.body, styles.body, { color: theme.quiet }]}>{body}</Text> : null}
        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { marginBottom: 26, alignItems: 'center' },
  words: { paddingHorizontal: 32, alignItems: 'center' },
  title: { fontSize: 24, lineHeight: 30, letterSpacing: -0.6, textAlign: 'center' },
  body: { marginTop: 8, maxWidth: 340, textAlign: 'center' },
  action: { marginTop: 22 },
});
