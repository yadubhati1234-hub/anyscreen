import { useState } from 'react';
import { type ImageSourcePropType, StyleSheet, View } from 'react-native';

import { Icon, play, Press, RollingNumber, useTheme } from '../../foundation';
import { Arrive, Btn, Card, Face, Field, fill, Grow, Head, listOf, PAD, R, styles as s, T, Trouble } from '../../foundation/kit';

export type Voter = { key: string; name: string; source: ImageSourcePropType };
export type Answer = { key: string; label: string; votes: Voter[] };
export type PollProps = {
  question: string;
  from: string;
  answers: Answer[];
  closes: string;
  /** Null takes the vote back. */
  onVote: (key: string | null) => Promise<void>;
  onAdd: (label: string) => Promise<void>;
};
const MOST = 5;

/** A question for a group. Vote, change it, take it back, add an answer, and see who voted for what. */
export function Poll({ question, from, answers, closes, onVote, onAdd }: PollProps) {
  const theme = useTheme();
  const [all, setAll] = useState(answers);
  const [mine, setMine] = useState<string | null>(null);
  const [going, setGoing] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ key: string | null } | null>(null);
  const [who, setWho] = useState(false);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [no, setNo] = useState<string | null>(null);
  const [shut, setShut] = useState(false);
  const count = (a: Answer) => a.votes.length + (mine === a.key ? 1 : 0);
  const sum = all.reduce((n, a) => n + count(a), 0);
  const most = Math.max(...all.map(count));
  const best = all.filter((a) => count(a) === most);
  const seen = mine !== null || shut;
  const vote = async (key: string | null) => {
    setFailed(null);
    setGoing(key ?? mine);
    try {
      await onVote(key);
      play('notch');
      setMine(key);
    } catch {
      play('refuse');
      setFailed({ key });
    }
    setGoing(null);
  };
  const add = async () => {
    const label = text.trim();
    if (!label) return setNo('Write an answer first');
    if (all.some((a) => a.label.toLowerCase() === label.toLowerCase())) return setNo('That answer is there already');
    try {
      await onAdd(label);
      setAll([...all, { key: label, label, votes: [] }]);
      setAdding(false);
      setText('');
      setNo(null);
    } catch {
      setNo('It couldn’t be added. Try again.');
    }
  };
  return (
    <Card label={question}>
      <View style={{ padding: PAD, gap: 14 }}>
        <Head title={question} sub={shut ? `Closed. ${best.length > 1 ? `${listOf(best.map((b) => b.label))} are level` : `${best[0].label} won`}` : `${from} asks, open until ${closes}`} />
        <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={question}>
          {all.map((a) => {
            const n = count(a);
            const on = mine === a.key;
            const share = sum ? n / sum : 0;
            return (
              <View key={a.key} style={{ gap: 6 }}>
                <Press accessibilityRole="radio" accessibilityLabel={seen ? `${a.label}, ${n} of ${sum} votes` : a.label} accessibilityState={{ checked: on, disabled: shut }} disabled={shut || !!going} feel="tick" onPress={() => vote(on ? null : a.key)} style={[styles.answer, { backgroundColor: fill(theme), borderColor: on ? theme.slab : 'transparent' }]}>
                  {seen ? <View style={[styles.share, { width: `${share * 100}%`, backgroundColor: on || (shut && best.includes(a)) ? theme.wash : theme.dark ? 'rgba(255,255,255,0.07)' : 'rgba(16,18,24,0.05)' }]} /> : null}
                  {shut && !on ? null : <View style={[styles.dot, { borderColor: on ? theme.slab : theme.faint, backgroundColor: on ? theme.slab : 'transparent', opacity: going === a.key ? 0.4 : 1 }]}>{on ? <Icon name="check" size={12} weight={3} color={theme.onSlab} /> : null}</View>}
                  <T style={[s.fill, { fontWeight: shut && best.includes(a) ? '500' : '400' }]} numberOfLines={1}>{a.label}</T>
                  {seen ? <RollingNumber text={`${Math.round(share * 100)}%`} size={15} color={theme.ink} /> : null}
                </Press>
                {who && (n > 0) ? (
                  <Arrive style={[s.row, { gap: 8, paddingLeft: 14 }]}>
                    <View style={s.row}>{a.votes.map((v, i) => <View key={v.key} style={{ marginLeft: i ? -6 : 0 }}><Face source={v.source} size={24} /></View>)}</View>
                    <T as="small" tone="quiet" style={s.fill}>{listOf([...a.votes.map((v) => v.name), ...(on ? ['you'] : [])])}</T>
                  </Arrive>
                ) : null}
              </View>
            );
          })}
        </View>
        {failed ? <Trouble action="Try again" onPress={() => vote(failed.key)}>Your vote didn’t count yet.</Trouble> : null}
        {!shut && all.length < MOST ? (
          <Grow>
            {adding ? (
              <Arrive key="field"><Field autoFocus label="Your answer" value={text} maxLength={30} error={no} onChangeText={(t) => { setText(t); setNo(null); }} onSubmitEditing={add} end={<Btn kind="plain" style={{ height: 38, paddingHorizontal: 12 }} label={text.trim() ? 'Add' : 'Cancel'} onPress={() => (text.trim() ? add() : (setAdding(false), setNo(null)))} />} /></Arrive>
            ) : (
              <Btn key="add" icon="plus" label="Add an answer" onPress={() => setAdding(true)} />
            )}
          </Grow>
        ) : null}
        <View style={s.between}>
          <T as="small" even tone="quiet">{sum} {sum === 1 ? 'vote' : 'votes'}{mine && !shut ? ', press yours to take it back' : ''}</T>
          <Btn kind="plain" style={{ height: 40, paddingHorizontal: 10, marginRight: -10 }} label={who ? 'Hide names' : 'Who voted'} onPress={() => setWho(!who)} />
        </View>
        <Btn kind={shut ? 'main' : 'soft'} label={shut ? 'Open it again' : 'Close the poll'} onPress={() => setShut(!shut)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  answer: { height: 48, borderRadius: R.key, borderCurve: 'continuous', borderWidth: 1, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13 },
  share: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
