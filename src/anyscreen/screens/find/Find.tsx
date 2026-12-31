import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, type TextInput, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Button } from '../../components/button';
import { Chips } from '../../components/chips';
import { Art, EmptyState } from '../../components/empty-state';
import { Header, useHeader } from '../../components/header';
import { PullDrop } from '../../components/pull-drop';
import { rank, SearchBar } from '../../components/search-bar';
import { Room, spring, tabular, type, useBack, useRoom, useTheme } from '../../foundation';
import { IndexList } from './IndexList';
import { type Item, tagsOf } from './layout';
import { Wall } from './Wall';

export type FindProps = {
  title: string;
  /** Everything there is, newest first. Null while it is loading. */
  items: readonly Item[] | null;
  /** They could not be loaded. */
  failed?: boolean;
  /** Fetches what is new. Then pass the new `items`. */
  onRefresh: () => Promise<unknown>;
  onOpen: (id: string) => void;
  words: {
    search: string;
    filters: string;
    refresh: string;
    /** "11 prints" */
    count: (n: number) => string;
    /** Nothing fits: what isn't there, and what would be found instead. */
    none: (query: string) => { title: string; body: string };
  };
};

/** Photographs as large as the page. The search shrinks them into a list, each from where it hangs. */
export function Find({ title, items, failed = false, onRefresh, onOpen, words }: FindProps) {
  const theme = useTheme();
  const { width, height } = useRoom();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [tag, setTag] = useState<string>();
  const field = useRef<ComponentRef<typeof TextInput>>(null);

  const all = useMemo(() => items ?? [], [items]);
  const hung = useMemo(() => (tag ? all.filter((item) => item.tags.includes(tag)) : all), [all, tag]);
  const fit = useMemo(() => rank(hung, query, (item) => `${item.title} ${item.place} ${item.tags.join(' ')}`), [hung, query]);

  const searching = !!items && (focused || query !== '');
  const [indexed, setIndexed] = useState(false);
  if (searching && !indexed) setIndexed(true);
  /** The index has its pictures. Until then the wall stays, or there would be a flash of empty page. */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!indexed) return setReady(false);
    // One slow picture is no reason to keep someone waiting.
    const id = setTimeout(setReady, 160, true);
    return () => clearTimeout(id);
  }, [indexed]);
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withSpring(searching && ready ? 1 : 0, TURN);
  }, [searching, ready, turn]);
  // Back on the wall, the index is taken away. By then the two look exactly the same.
  useAnimatedReaction(
    () => turn.value < 0.002,
    (back, before) => {
      if (back && before === false) scheduleOnRN(setIndexed, false);
    },
  );
  const leave = () => {
    setQuery('');
    field.current?.blur();
  };
  useBack(searching, leave);

  /** The wall's own scroll. The header needs it for the line under it, and the index to know where the photographs hang. */
  const link = useHeader();
  const { y } = link;
  const top = link.heights?.shut ?? 0;

  const walled = useAnimatedStyle(() => ({ opacity: turn.value > 0.002 ? 0 : 1 }));
  const listed = useAnimatedStyle(() => ({ opacity: turn.value > 0.002 ? 1 : 0 }));
  const missing = searching && !fit.length;
  const none = words.none(query.trim());
  return (
    <Room ground={theme.ground}>
    <View style={[styles.screen, { backgroundColor: theme.ground }]}>
      <Header
        title={title}
        large={false}
        link={link}
        right={<Text style={[type.body, tabular, styles.count, { color: theme.quiet }]}>{items ? words.count(fit.length) : ''}</Text>}
        footer={
          <View style={styles.tools}>
            <View style={styles.inside}>
              <SearchBar
                ref={field}
                value={query}
                onChangeText={setQuery}
                placeholder={words.search}
                autoCorrect={false}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </View>
            <View style={[styles.inside, !items && !failed && styles.kept]}>
              <Chips label={words.filters} bleed={24} options={tagsOf(all)} selected={tag ? [tag] : []} onChange={([next]) => setTag(next)} />
            </View>
          </View>
        }
      />
      {failed ? null : (
        <Animated.View aria-hidden={searching} pointerEvents={searching ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, walled]}>
          <PullDrop header={link} onRefresh={onRefresh} label={words.refresh}>
            {(list) => <Wall list={list} items={items && hung} filter={tag} width={width} onOpen={onOpen} />}
          </PullDrop>
        </Animated.View>
      )}
      {top ? (
        <View pointerEvents="box-none" style={[styles.under, { marginTop: top }]}>
          {failed ? (
            <EmptyState
              style={styles.failed}
              art={<Art.Cable size={height * 0.24} />}
              title="No connection"
              body="What you have seen before is still here once you are back."
              action={<Button kind="quiet" label="Try again" onPress={onRefresh} />}
            />
          ) : null}
          {indexed ? (
            <Animated.View pointerEvents={searching ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, listed]}>
              <IndexList all={all} hung={hung} fit={fit} turn={turn} y={y} width={width} onOpen={onOpen} onReady={() => setReady(true)} />
            </Animated.View>
          ) : null}
          {missing ? (
            <EmptyState
              style={[StyleSheet.absoluteFill, styles.none]}
              art={
                <View style={styles.lens}>
                  <Art.Lens size={Math.min(170, height * 0.2)} />
                </View>
              }
              title={none.title}
              body={none.body}
            />
          ) : null}
        </View>
      ) : null}
    </View>
    </Room>
  );
}

/** Large pictures move a long way here. Any faster and the eye loses the one it was looking at. */
const TURN = spring(0.56, 0.96);

const styles = StyleSheet.create({
  screen: { flex: 1 },
  under: { flex: 1 },
  tools: { gap: 12, paddingBottom: 14 },
  inside: { paddingHorizontal: 24 },
  // The room of the chips while there are none yet, so nothing jumps when they come.
  kept: { minHeight: 40 },
  count: { marginRight: 10 },
  failed: { paddingTop: 48 },
  none: { paddingTop: 20 },
  lens: { paddingLeft: 24 },
});
