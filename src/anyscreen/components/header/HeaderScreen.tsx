import type { ReactNode } from 'react';
import { type ScrollViewProps, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useInsets, useTheme } from '../../foundation';
import { Header, type HeaderProps } from './Header';
import { useHeader } from './useHeader';

export type HeaderScreenProps = Omit<HeaderProps, 'link'> & {
  /** The page. For a long list, use `useHeader` with a list of your own instead. */
  children: ReactNode;
  /** Anything else for the scroll view, such as `refreshControl`. */
  scroll?: Omit<ScrollViewProps, 'children' | 'style' | 'onLayout' | 'onContentSizeChange' | 'snapToOffsets'>;
};

/** A whole page: a large title that goes up into the bar, and what scrolls under it. */
export function HeaderScreen({ children, scroll, style, ...header }: HeaderScreenProps) {
  const theme = useTheme();
  const insets = useInsets();
  const link = useHeader();
  return (
    <View style={[styles.screen, { backgroundColor: theme.ground }, style]}>
      <Header {...header} link={link} />
      <Animated.ScrollView
        {...scroll}
        {...link.scroll}
        contentContainerStyle={[{ paddingBottom: insets.bottom + 24, paddingLeft: insets.left, paddingRight: insets.right }, scroll?.contentContainerStyle, link.scroll.contentContainerStyle]}
      >
        {children}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
