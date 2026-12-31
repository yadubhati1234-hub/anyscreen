import { useRef, useState } from 'react';
import { type HostInstance, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/button';
import { Dialog } from '../../../components/dialog';
import { type, useTheme } from '../../../foundation';
import { Found } from '../Found';
import type { Person } from '../values';

type AccountPageProps = {
  person: Person;
  /** What is lost, in numbers: "214 notes". */
  stake: string;
  /** What the person has to know before it is gone. */
  warning: string;
  /** Answers with nothing when everything is gone, or with what to tell the person. */
  onDelete: () => Promise<string | void>;
  found: string | null;
};

/** The address, and the one thing in here that can't be undone. */
export function AccountPage({ person, stake, warning, onDelete, found }: AccountPageProps) {
  const theme = useTheme();
  const button = useRef<HostInstance>(null);
  const [asking, setAsking] = useState(false);
  const [refusal, setRefusal] = useState('');
  const at = person.email.lastIndexOf('@');

  const remove = async () => {
    setRefusal((await onDelete().catch(() => 'No connection. Nothing was deleted.')) ?? '');
  };
  return (
    <View style={styles.page}>
      <Found on={found === 'email'}>
        <Text accessibilityLabel={person.email} adjustsFontSizeToFit numberOfLines={2} style={[styles.email, { color: theme.ink }]}>
          {person.email.slice(0, at)}
          {'\n'}
          {person.email.slice(at)}
        </Text>
        <Text style={[type.body, styles.under, { color: theme.quiet }]}>We mail a code here when you sign in</Text>
      </Found>
      <View style={styles.end}>
        <Button ref={button} kind="quiet" label="Delete everything" onPress={() => setAsking(true)} />
        <Text accessibilityLiveRegion="polite" style={[type.small, styles.under, { color: refusal ? theme.ink : theme.quiet }]}>
          {refusal || `Your account and ${stake}`}
        </Text>
      </View>
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        origin={button}
        title={`Delete ${stake}?`}
        body={warning}
        actions={[
          { label: 'Keep them', kind: 'main' },
          { label: 'Delete', kind: 'danger', onPress: remove },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingTop: 20 },
  email: { fontSize: 46, lineHeight: 54, fontWeight: '500', letterSpacing: -1.6, marginLeft: -2 },
  under: { marginTop: 8 },
  end: { marginTop: 64 },
});
