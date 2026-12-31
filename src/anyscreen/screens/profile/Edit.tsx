import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/button';
import { TextField } from '../../components/text-field';
import { useBack } from '../../foundation';
import type { Self } from './types';

type EditProps = { self: Self; onSave: (self: Self) => Promise<boolean | void>; onCancel: () => void };

/** The words of the page as fields, right where they stood. */
export function Edit({ self, onSave, onCancel }: EditProps) {
  const [draft, setDraft] = useState(self);
  const change = (part: keyof Self) => (text: string) => setDraft((now) => ({ ...now, [part]: text }));
  const nameless = !draft.name.trim();
  useBack(true, onCancel);
  return (
    <View style={styles.fields}>
      <TextField look="box" label="Name" value={draft.name} onChangeText={change('name')} error={nameless ? 'People need something to call you' : null} autoComplete="name" autoCapitalize="words" />
      <TextField look="box" label="Where you are" value={draft.place} onChangeText={change('place')} />
      <TextField look="box" label="About you" value={draft.about} onChangeText={change('about')} multiline maxLines={5} />
      <View style={styles.keys}>
        <Button kind="quiet" label="Cancel" onPress={onCancel} />
        <Button wide label="Save" disabled={nameless} onPress={() => onSave({ name: draft.name.trim(), place: draft.place.trim(), about: draft.about.trim() })} style={styles.save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { paddingHorizontal: 16, paddingTop: 20, gap: 2 },
  keys: { flexDirection: 'row', gap: 10, marginTop: 4 },
  save: { flex: 1 },
});
