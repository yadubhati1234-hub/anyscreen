import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, play, Press, useTheme } from '../../foundation';
import { Arrive, Bar, Btn, Card, Field, Head, Key, Line, PAD, styles as s, T, Told } from '../../foundation/kit';

export type Task = { key: string; text: string; done?: boolean };
export type ChecklistProps = { title: string; tasks: Task[]; onChange: (tasks: Task[]) => void };

/** A list to tick off. Write, change in place, move, delete with a way back, and put the finished ones away. */
export function Checklist({ title, tasks, onChange }: ChecklistProps) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [hide, setHide] = useState(false);
  const [undo, setUndo] = useState<{ say: string; before: Task[]; n: number } | null>(null);
  const n = useRef(0);
  const done = tasks.filter((t) => t.done).length;
  const seen = hide ? tasks.filter((t) => !t.done) : tasks;
  const drop = (gone: Task[], say: string) => {
    setUndo({ say, before: tasks, n: (n.current += 1) });
    onChange(tasks.filter((t) => !gone.includes(t)));
    setOpen(null);
  };
  const change = (next: Task[]) => {
    setUndo(null);
    onChange(next);
  };
  const add = () => {
    if (!text.trim()) return;
    play('notch');
    change([...tasks, { key: `new-${(n.current += 1)}-${tasks.length}`, text: text.trim() }]);
    setText('');
  };
  const tick = (t: Task) => {
    play(t.done ? 'tick' : done + 1 === tasks.length ? 'confirm' : 'notch');
    change(tasks.map((x) => (x === t ? { ...x, done: !x.done } : x)));
  };
  const save = (t: Task) => {
    if (draft.trim() && draft.trim() !== t.text) change(tasks.map((x) => (x === t ? { ...x, text: draft.trim() } : x)));
    setOpen(null);
  };
  const shift = (t: Task, by: number) => {
    const next = [...tasks];
    const from = next.indexOf(t);
    const other = seen[seen.indexOf(t) + by];
    if (!other) return;
    next.splice(from, 1);
    next.splice(tasks.indexOf(other), 0, t);
    change(next);
  };
  return (
    <Card label={title}>
      <View style={{ padding: PAD, gap: 14 }}>
        <Head title={title} sub={!tasks.length ? 'Nothing to do' : done === tasks.length ? 'All done' : `${done} of ${tasks.length} done`}>
          {done ? <Btn label={hide ? 'Show done' : 'Hide done'} style={{ height: 40 }} onPress={() => { setHide(!hide); setOpen(null); }} /> : null}
        </Head>
        <Bar share={tasks.length ? done / tasks.length : 0} tone={done && done === tasks.length ? 'good' : 'slab'} />
        <View style={{ marginHorizontal: -8 }}>
          {seen.map((t, i) => (
            <View key={t.key}>
              {i ? <Line /> : null}
              {open === t.key ? (
                <Arrive style={{ gap: 8, paddingVertical: 8, paddingHorizontal: 8 }}>
                  <Field autoFocus label="Task" value={draft} onChangeText={setDraft} onSubmitEditing={() => save(t)} />
                  <View style={[s.row, { gap: 6 }]}>
                    <Key icon="arrow-up" label="Move up" disabled={i === 0} onPress={() => shift(t, -1)} />
                    <Key icon="arrow-down" label="Move down" disabled={i === seen.length - 1} onPress={() => shift(t, 1)} />
                    <Key icon="trash" label="Delete this task" onPress={() => drop([t], 'Task deleted')} />
                    <View style={s.fill} />
                    <Btn kind="main" style={{ height: 40 }} label="Done" says="Finish changing" onPress={() => save(t)} />
                  </View>
                </Arrive>
              ) : (
                <View style={[s.row, { minHeight: 48 }]}>
                  <Press accessibilityRole="checkbox" accessibilityLabel={t.text} accessibilityState={{ checked: !!t.done }} onPress={() => tick(t)} style={styles.tick}>
                    <View style={[styles.box, { borderColor: t.done ? theme.slab : theme.faint, backgroundColor: t.done ? theme.slab : 'transparent' }]}>{t.done ? <Icon name="check" size={14} weight={2.8} color={theme.onSlab} /> : null}</View>
                  </Press>
                  <Press row={{ borderRadius: 10 }} accessibilityLabel={`Change ${t.text}`} onPress={() => { setOpen(t.key); setDraft(t.text); }} style={styles.text}>
                    <T tone={t.done ? 'quiet' : 'ink'} style={{ textDecorationLine: t.done ? 'line-through' : 'none' }}>{t.text}</T>
                  </Press>
                </View>
              )}
            </View>
          ))}
          {seen.length ? null : <T tone="quiet" style={{ textAlign: 'center', paddingVertical: 14 }}>{tasks.length ? 'Everything is ticked off' : 'Write the first task below'}</T>}
        </View>
        {undo ? <Told key={undo.n} seconds={6} onGone={() => setUndo(null)} onAction={() => { onChange(undo.before); setUndo(null); }}>{undo.say}</Told> : done > 1 ? <Btn label={`Clear the ${done} done`} onPress={() => drop(tasks.filter((t) => t.done), `${done} tasks cleared`)} /> : null}
        <Field label="Add a task" value={text} maxLength={60} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" end={<Key bare icon="plus" label="Add" disabled={!text.trim()} onPress={add} />} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  tick: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  box: { width: 24, height: 24, borderRadius: 8, borderCurve: 'continuous', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 6 },
});
