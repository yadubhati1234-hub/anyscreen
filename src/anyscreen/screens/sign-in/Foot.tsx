import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/button';
import { tabular, type, useTheme } from '../../foundation';

type FootProps = {
  note: { text: string; loud: boolean };
  /** Seconds until a new code can be asked for. */
  left: number;
  /** Nothing more to ask for: the code was right. */
  done: boolean;
  words: { again: string; againIn: (time: string) => string };
  onResend: () => Promise<boolean>;
};

/** Under the code: how it went on the left, and a way to another one on the right. */
export function Foot({ note, left, done, words, onResend }: FootProps) {
  const theme = useTheme();
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <View style={styles.foot}>
      <Text accessibilityLiveRegion="polite" style={[note.loud ? type.label : type.body, styles.note, { color: note.loud && !done ? theme.bad : note.loud ? theme.ink : theme.quiet }]}>
        {note.text}
      </Text>
      {done ? null : left > 0 ? (
        <Text style={[type.body, tabular, styles.line, { color: theme.quiet }]}>{words.againIn(time)}</Text>
      ) : (
        <Button kind="bare" size="small" label={words.again} onPress={onResend} style={styles.again} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: 'row', gap: 16, minHeight: 44 },
  note: { flex: 1, lineHeight: 24 },
  line: { lineHeight: 24 },
  again: { marginTop: -8 },
});
