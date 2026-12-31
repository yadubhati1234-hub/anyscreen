import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, useAnimatedStyle } from 'react-native-reanimated';

import { Placeholder } from '../../components/placeholder';
import { PullDropRow } from '../../components/pull-drop';
import { springs, type, useHover, useInsets, useTheme } from '../../foundation';
import { type Item, WORDS } from './layout';

type WallProps = {
  /** What `PullDrop` wants on the list. */
  list: ComponentProps<typeof Animated.ScrollView>;
  /** Null while they are loading. */
  items: readonly Item[] | null;
  /** The filter in use. When it changes, the photographs that stay move up. */
  filter: string | undefined;
  width: number;
  onOpen: (id: string) => void;
};

/** The photographs as large as the page, one under the other. */
export function Wall({ list, items, filter, width, onOpen }: WallProps) {
  const insets = useInsets();
  const seen = useRef(new Set<string>());

  // A photograph that arrives by pulling makes its own room. Only the filter needs the others to move by themselves.
  const [before, setBefore] = useState(filter);
  const [moving, setMoving] = useState(false);
  if (before !== filter) {
    setBefore(filter);
    setMoving(true);
  }
  useEffect(() => {
    if (!moving) return;
    const id = setTimeout(setMoving, 700, false);
    return () => clearTimeout(id);
  }, [moving, filter]);

  return (
    <Animated.ScrollView
      {...list}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{ paddingBottom: insets.bottom }, list.contentContainerStyle]}
    >
      {items
        ? items.map((item) => (
            <Animated.View key={item.id} layout={moving ? CLOSE_UP : undefined} exiting={moving ? FadeOut.duration(140) : undefined}>
              <PullDropRow>
                <Piece item={item} width={width} seen={seen.current} onOpen={onOpen} />
              </PullDropRow>
            </Animated.View>
          ))
        : [0, 1].map((i) => <Piece key={i} width={width} seen={seen.current} onOpen={onOpen} />)}
    </Animated.ScrollView>
  );
}

type PieceProps = { item?: Item; width: number; seen: Set<string>; onOpen: (id: string) => void };

/** One photograph with its title. Until the file is there, a placeholder in its shape. */
function Piece({ item, width, seen, onOpen }: PieceProps) {
  const theme = useTheme();
  const [ready, setReady] = useState(!!item && seen.has(item.id));
  const { over, hover } = useHover();
  // Under a mouse the picture comes a little closer, inside its own edges.
  const near = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.025 * over.value }] }));
  const height = item ? Math.round((width * item.height) / item.width) : width;
  return (
    <Pressable
      {...hover}
      disabled={!item}
      // Until the photograph is known there is nothing to say about it.
      accessible={!!item}
      aria-hidden={!item}
      accessibilityRole={item ? 'button' : undefined}
      accessibilityLabel={item ? [item.title, item.place, item.aside].filter(Boolean).join(', ') : undefined}
      onPress={() => item && onOpen(item.id)}
    >
      <Placeholder ready={ready} radius={0}>
        {item ? (
          <View style={styles.frame}>
            <Animated.Image
              source={item.source}
              onLoad={() => {
                seen.add(item.id);
                setReady(true);
              }}
              style={[{ width, height }, near]}
            />
          </View>
        ) : (
          <View style={{ width, height }} />
        )}
      </Placeholder>
      <View style={styles.words}>
        <Placeholder ready={ready} last={0.6}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.title, { color: theme.ink }]}>
            {item?.title ?? ' '}
          </Text>
        </Placeholder>
        <Placeholder ready={ready} last={0.4}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[type.body, { color: theme.quiet }]}>
            {item?.place ?? ' '}
          </Text>
        </Placeholder>
        {item?.aside && ready ? (
          <Text maxFontSizeMultiplier={1.2} style={[type.body, styles.aside, { color: theme.quiet }]}>
            {item.aside}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const CLOSE_UP = LinearTransition.springify().mass(1).stiffness(springs.sheet.stiffness).damping(springs.sheet.damping);

export const TITLE = { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.5 } as const;
/** From the lower edge of a photograph to its title. */
export const ABOVE = 14;

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  words: { height: WORDS, paddingHorizontal: 24, paddingTop: ABOVE },
  title: TITLE,
  aside: { position: 'absolute', right: 24, top: ABOVE + TITLE.lineHeight },
});
