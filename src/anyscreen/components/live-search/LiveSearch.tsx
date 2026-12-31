import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { type ImageSourcePropType, StyleSheet, type TextInput, View } from 'react-native';

import { Icon, type IconName, play, Press, useTheme } from '../../foundation';
import { Arrive, Btn, Card, Chip, Ending, Field, fill, Key, PAD, Photo, R, Spinner, styles as s, T, Told, Trouble } from '../../foundation/kit';
import { marked } from './words';

export type Hit = { key: string; title: string; detail: string; kind: string; source?: ImageSourcePropType; icon?: IconName };
export type LiveSearchProps = {
  label: string;
  kinds: { key: string; label: string }[];
  recent: string[];
  /** Rejects when it couldn't search. */
  onSearch: (text: string) => Promise<Hit[]>;
  onOpen: (hit: Hit) => void;
};
const ROOM = 5;

/** Search as you type, with what you looked for last, filters, and words for when nothing is found. The arrow keys work too. */
export function LiveSearch({ label, kinds, recent, onSearch, onOpen }: LiveSearchProps) {
  const theme = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<string | null>(null);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [stage, setStage] = useState<'idle' | 'busy' | 'failed'>('idle');
  const [turn, setTurn] = useState(0);
  const [at, setAt] = useState(-1);
  const [past, setPast] = useState(recent);
  const [gone, setGone] = useState<string[] | null>(null);
  const [open, setOpen] = useState<Hit | null>(null);
  const search = useRef(onSearch);
  search.current = onSearch;
  const q = text.trim();
  useEffect(() => {
    setAt(-1);
    if (!q) {
      setHits(null);
      return setStage('idle');
    }
    let live = true;
    setStage('busy');
    const id = setTimeout(() => {
      search.current(q).then(
        (h) => { if (live) { setHits(h); setStage('idle'); } },
        () => { if (live) { setHits(null); setStage('failed'); } },
      );
    }, 250);
    return () => { live = false; clearTimeout(id); };
  }, [q, turn]);
  const right = (hits ?? []).filter((h) => !kind || h.kind === kind);
  const seen = right.slice(0, ROOM);
  const go = (h: Hit) => {
    play('notch');
    setPast((p) => [h.title, ...p.filter((x) => x !== h.title)].slice(0, 4));
    setGone(null);
    setOpen(h);
    onOpen(h);
  };
  const clear = () => {
    setText('');
    setOpen(null);
    input.current?.focus();
  };
  const key = (e: { nativeEvent: { key: string }; preventDefault: () => void }) => {
    const name = e.nativeEvent.key;
    const by = name === 'ArrowDown' ? 1 : name === 'ArrowUp' ? -1 : 0;
    if (by && seen.length) {
      e.preventDefault();
      setAt((a) => (a + by + seen.length + (a < 0 && by < 0 ? 1 : 0)) % seen.length);
    } else if (name === 'Escape') clear();
  };
  return (
    <Card label={label}>
      <View style={{ padding: PAD, gap: 12 }}>
        <Field field={input} icon="search" label={label} value={text} autoCorrect={false} autoCapitalize="none" returnKeyType="search" onKeyPress={key} onChangeText={(t) => { setText(t); setOpen(null); }} onSubmitEditing={() => { const h = seen[Math.max(0, at)]; if (h) go(h); }} end={stage === 'busy' ? <View style={styles.end}><Spinner /></View> : text ? <Key bare icon="close" label="Clear" onPress={clear} /> : null} />
        <View style={[s.row, { gap: 6 }]}>
          <Chip label="All" on={!kind} onPress={() => setKind(null)} />
          {kinds.map((k) => <Chip key={k.key} label={hits ? `${k.label} ${hits.filter((h) => h.kind === k.key).length}` : k.label} on={kind === k.key} onPress={() => setKind(kind === k.key ? null : k.key)} />)}
        </View>
        <View style={{ minHeight: 290 }}>
          {open ? (
            <Arrive key={open.key} style={{ gap: 14 }}>
              {open.source ? <Photo source={open.source} label={open.title} style={{ height: 170, borderRadius: R.box }} /> : null}
              <View>
                <T as="title">{open.title}</T>
                <T tone="quiet">{open.detail}</T>
              </View>
              <Btn icon="arrow-left" label="Back to the results" onPress={() => setOpen(null)} />
            </Arrive>
          ) : stage === 'failed' ? (
            <Arrive><Trouble action="Try again" onPress={() => setTurn(turn + 1)}>You’re offline, so nothing could be searched.</Trouble></Arrive>
          ) : !q ? (
            <Arrive key="past" style={{ gap: 4 }}>
              <View style={[s.between, { minHeight: 40 }]}>
                <T as="small" tone="quiet">{past.length ? 'You looked for' : 'Nothing looked for yet'}</T>
                {past.length ? <Btn kind="plain" style={{ height: 40, paddingHorizontal: 10, marginRight: -10 }} label="Clear" says="Clear what you looked for" onPress={() => { setGone(past); setPast([]); }} /> : null}
              </View>
              {gone ? <Told seconds={6} onGone={() => setGone(null)} onAction={() => { setPast(gone); setGone(null); }}>List cleared</Told> : null}
              {past.map((p) => (
                <Press key={p} row={{ borderRadius: 12, marginHorizontal: -8 }} accessibilityLabel={`Search ${p}`} onPress={() => setText(p)} style={[s.row, styles.past]}>
                  <Icon name="clock" size={18} color={theme.quiet} />
                  <T style={s.fill}>{p}</T>
                </Press>
              ))}
            </Arrive>
          ) : hits && !right.length ? (
            <Ending icon="search" tone="quiet" title={`Nothing for “${q}”`} detail={kind && hits.length ? `${hits.length} in the other groups` : 'Check the spelling or use fewer words'}>
              {kind && hits.length ? <Btn kind="main" style={s.fill} label="Look everywhere" onPress={() => setKind(null)} /> : <Btn kind="main" style={s.fill} label="Clear the search" onPress={clear} />}
            </Ending>
          ) : (
            <View accessibilityLabel="Results">
              {seen.map((h, i) => (
                <Press key={h.key} row={{ borderRadius: 14, marginHorizontal: -8 }} accessibilityLabel={`${h.title}, ${h.detail}`} accessibilityState={{ selected: i === at }} onPress={() => go(h)} style={[s.row, styles.hit, { backgroundColor: i === at ? theme.wash : 'transparent' }]}>
                  {h.source ? <Photo source={h.source} style={styles.photo} /> : <View style={[styles.photo, { backgroundColor: fill(theme), alignItems: 'center', justifyContent: 'center' }]}><Icon name={h.icon ?? 'person'} size={18} color={theme.quiet} /></View>}
                  <View style={s.fill}>
                    <T numberOfLines={1}>{marked(h.title, q).map((p, j) => <T key={j} style={{ fontWeight: p.hit ? '600' : '400', color: p.hit ? theme.tint : theme.ink }}>{p.text}</T>)}</T>
                    <T as="small" tone="quiet" numberOfLines={1}>{h.detail}</T>
                  </View>
                </Press>
              ))}
              {right.length > ROOM ? <T as="small" tone="quiet" style={{ paddingTop: 8 }}>{right.length - ROOM} more. Type on to narrow it down.</T> : null}
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  end: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  past: { gap: 12, height: 46, paddingHorizontal: 8 },
  hit: { gap: 12, height: 56, paddingHorizontal: 8, borderRadius: 14 },
  photo: { width: 42, height: 42, borderRadius: R.small },
});
