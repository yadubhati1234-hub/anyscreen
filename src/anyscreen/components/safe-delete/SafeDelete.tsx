import { useState } from 'react';
import { type ImageSourcePropType, StyleSheet, View } from 'react-native';

import { play } from '../../foundation';
import { Arrive, Btn, Card, Ending, Field, Head, PAD, Photo, R, Shake, styles as s, T, Told, Trouble } from '../../foundation/kit';

export type SafeDeleteProps = {
  name: string;
  about: string;
  photos: ImageSourcePropType[];
  /** What goes with it, in words. */
  loses: string;
  onDelete: () => Promise<void>;
  onRestore: () => Promise<void>;
};

/** Deleting something that matters: it says what goes, asks for the name, and can be taken back for ten seconds. */
export function SafeDelete({ name, about, photos, loses, onDelete, onRestore }: SafeDeleteProps) {
  const [stage, setStage] = useState<'idle' | 'ask' | 'busy' | 'failed' | 'gone' | 'restoring' | 'forever'>('idle');
  const [text, setText] = useState('');
  const [no, setNo] = useState(0);
  const [saved, setSaved] = useState(false);
  const right = text.trim().toLowerCase() === name.toLowerCase();
  const go = async () => {
    if (!right) {
      play('refuse');
      return setNo(no + 1);
    }
    setStage('busy');
    try {
      await onDelete();
      play('confirm');
      setText('');
      setNo(0);
      setStage('gone');
    } catch {
      play('refuse');
      setStage('failed');
    }
  };
  const restore = async () => {
    setStage('restoring');
    await onRestore();
    setSaved(true);
    setStage('idle');
  };
  const stop = () => {
    setStage('idle');
    setText('');
    setNo(0);
  };
  if (stage === 'gone' || stage === 'restoring' || stage === 'forever') {
    return (
      <Card label="Deleted">
        <View style={{ padding: PAD, gap: 16 }}>
          <Ending icon="trash" tone="quiet" title={stage === 'forever' ? `${name} is gone for good` : `${name} is deleted`} detail={stage === 'forever' ? undefined : 'You can still take this back'}>
            {stage === 'forever' ? <Btn kind="main" style={s.fill} label="Start the example again" onPress={() => { setSaved(false); setStage('idle'); }} /> : null}
          </Ending>
          {stage === 'gone' ? <Told seconds={10} onGone={() => setStage('forever')} onAction={restore}>Deleting for good</Told> : null}
          {stage === 'restoring' ? <Btn label="Undo" going="busy" busy="Bringing it back" onPress={restore} /> : null}
        </View>
      </Card>
    );
  }
  const open = stage !== 'idle';
  return (
    <Card label={name}>
      <View style={{ padding: PAD, gap: 14 }}>
        <Head title={name} sub={about} />
        <View style={[s.row, { gap: 6 }]}>
          {photos.map((p, i) => <Photo key={i} source={p} style={styles.photo} />)}
        </View>
        {open ? (
          <Arrive style={{ gap: 12 }}>
            <T as="small" tone="quiet">{loses}</T>
            <Shake times={no}>
              <Field label={`Type ${name}`} value={text} autoCorrect={false} autoCapitalize="none" editable={stage !== 'busy'} error={no && !right ? `Type the name to go on: ${name}` : null} onChangeText={(t) => { setText(t); setStage('ask'); }} onSubmitEditing={go} />
            </Shake>
            {stage === 'failed' ? <Trouble>It couldn’t be deleted. Everything is still here.</Trouble> : null}
            <View style={[s.row, { gap: 8 }]}>
              <Btn kind="quiet" style={s.fill} label="Keep it" disabled={stage === 'busy'} onPress={stop} />
              <Btn style={s.fill} kind="bad" label={stage === 'failed' ? 'Try again' : 'Delete album'} going={stage === 'busy' ? 'busy' : 'idle'} busy="Deleting" onPress={go} />
            </View>
          </Arrive>
        ) : (
          <>
            {saved ? <Told tone="good">Back again, nothing was lost</Told> : null}
            <Btn kind="bad" icon="trash" label="Delete album" onPress={() => { setSaved(false); setStage('ask'); }} />
          </>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({ photo: { flex: 1, height: 92, borderRadius: R.small } });
