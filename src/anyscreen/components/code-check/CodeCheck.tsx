import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { play, useTheme } from '../../foundation';
import { Arrive, Btn, Card, Ending, fill, Head, PAD, R, Shake, Spinner, styles as s, T } from '../../foundation/kit';

export type CodeCheckProps = {
  /** Where the code was sent, partly hidden. */
  to: string;
  length?: number;
  /** Seconds until a new code can be asked for. */
  wait?: number;
  /** True when the code is right. Rejects when it couldn't be checked. */
  onCheck: (code: string) => Promise<boolean>;
  onResend: () => Promise<void>;
  onSignOut?: () => void;
};
const TRIES = 3;

/** The code from a message. It can be typed or pasted, checks itself, and says how many tries are left. */
export function CodeCheck({ to, length = 6, wait = 20, onCheck, onResend, onSignOut }: CodeCheckProps) {
  const theme = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [on, setOn] = useState(false);
  const [left, setLeft] = useState(TRIES);
  const [until, setUntil] = useState(wait);
  const [no, setNo] = useState(0);
  const [stage, setStage] = useState<'edit' | 'busy' | 'wrong' | 'failed' | 'sending' | 'sent' | 'right'>('edit');
  useEffect(() => {
    if (until <= 0) return;
    const id = setTimeout(() => setUntil(until - 1), 1000);
    return () => clearTimeout(id);
  }, [until]);
  const check = async (code: string) => {
    setStage('busy');
    try {
      if (await onCheck(code)) {
        play('confirm');
        return setStage('right');
      }
      setLeft(left - 1);
      setText('');
      setStage('wrong');
    } catch {
      setStage('failed');
    }
    play('refuse');
    setNo((n) => n + 1);
  };
  const type = (t: string) => {
    const code = t.replace(/\D/g, '').slice(0, length);
    setText(code);
    if (code.length === length) check(code);
    else if (stage !== 'edit') setStage('edit');
  };
  const again = async () => {
    setStage('sending');
    await onResend();
    setText('');
    setLeft(TRIES);
    setUntil(wait);
    setStage('sent');
    input.current?.focus();
  };
  if (stage === 'right') {
    return (
      <Card label="Signed in">
        <View style={{ padding: PAD }}>
          <Ending icon="lock" tone="good" title="You’re signed in" detail="This device is remembered for 30 days">
            <Btn style={s.fill} label="Sign out" onPress={() => { onSignOut?.(); setText(''); setLeft(TRIES); setUntil(wait); setStage('edit'); }} />
          </Ending>
        </View>
      </Card>
    );
  }
  const shut = left === 0;
  const bad = stage === 'wrong' || stage === 'failed' || shut;
  const say = shut ? 'Three wrong codes. Ask for a new one.' : stage === 'wrong' ? `That isn’t the code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : stage === 'failed' ? 'The code couldn’t be checked. You’re offline.' : stage === 'busy' ? 'Checking' : stage === 'sent' ? 'A new code is on its way' : 'You can paste it too';
  return (
    <Card label="Code">
      <Arrive key="edit" style={{ padding: PAD, gap: 16 }}>
        <Head title="Type the code" sub={`Sent to ${to}`} />
        <Shake times={no}>
          <View>
            <View pointerEvents="none" style={[s.row, { gap: 7 }]}>
              {Array.from({ length }, (_, i) => {
                const here = on && !shut && i === Math.min(text.length, length - 1) && stage !== 'busy';
                return (
                  <View key={i} style={[styles.box, { backgroundColor: fill(theme), borderColor: bad ? theme.bad : here ? theme.slab : 'transparent', marginLeft: i === length / 2 ? 9 : 0, opacity: shut ? 0.5 : 1 }]}>
                    {text[i] ? <T as="big" even>{text[i]}</T> : here ? <View style={{ width: 2, height: 22, borderRadius: 1, backgroundColor: theme.slab }} /> : null}
                  </View>
                );
              })}
            </View>
            <TextInput ref={input} accessibilityLabel={`Code with ${length} digits`} value={text} onChangeText={type} editable={!shut && stage !== 'busy' && stage !== 'sending'} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" caretHidden onFocus={() => setOn(true)} onBlur={() => setOn(false)} style={styles.input} />
          </View>
        </Shake>
        <View style={[s.row, { gap: 8, minHeight: 20 }]}>
          {stage === 'busy' ? <Spinner size={14} /> : null}
          <T as="small" accessibilityRole="alert" tone={bad ? 'bad' : 'quiet'}>{say}</T>
        </View>
        {stage === 'failed' ? <Btn kind="main" label="Check again" onPress={() => check(text)} /> : null}
        <Btn kind="main" label={until > 0 && !shut ? `New code in ${until} s` : 'Send a new code'} disabled={(until > 0 && !shut) || stage === 'busy'} going={stage === 'sending' ? 'busy' : 'idle'} busy="Sending" onPress={again} />
      </Arrive>
    </Card>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, height: 56, borderRadius: R.key, borderCurve: 'continuous', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  input: { ...StyleSheet.absoluteFill, opacity: 0.02, fontSize: 16, color: 'transparent', outlineStyle: 'none' } as object,
});
