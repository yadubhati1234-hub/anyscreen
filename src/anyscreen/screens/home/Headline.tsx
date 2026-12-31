import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Placeholder } from '../../components/placeholder';
import { WordChange } from '../../components/word-change';
import { useRoom, useTheme } from '../../foundation';
import { sizeFor } from './day';

type HeadlineProps = {
  /** What, over when. Null while nobody knows yet. */
  lines: readonly [string, string] | null;
};

/** What comes next, as the headline of its card. When it is done, it turns into the thing after it. */
export function Headline({ lines }: HeadlineProps) {
  const theme = useTheme();
  const { width } = useRoom();
  const size = sizeFor(lines ?? ['', ''], width - 180, 46);

  // A placeholder lets one plain text come up. After that the letters have to be able to move.
  const [settled, setSettled] = useState(!!lines);
  const known = !!lines;
  useEffect(() => {
    if (!known) return;
    const id = setTimeout(setSettled, 900, true);
    return () => clearTimeout(id);
  }, [known]);

  const tall = Math.ceil(size * LEADING);
  const face = { fontSize: size, lineHeight: tall, letterSpacing: size * TIGHT, color: theme.ink };
  const up = { marginTop: size * -0.27 };
  return (
    <View accessibilityRole="header" style={{ marginLeft: size * -0.055, marginTop: size * -0.09, height: tall * 2 - size * 0.27 }}>
      {[0, 1].map((i) => (
        <View key={i} style={i ? up : null}>
          {settled && lines ? (
            <WordChange weight="700" text={lines[i]} size={size} tracking={size * TIGHT} announce={i === 0} />
          ) : (
            <Placeholder ready={known} last={i ? 0.8 : 0.6} radius={8}>
              <Text allowFontScaling={false} numberOfLines={1} style={[styles.text, face]}>
                {lines?.[i] ?? ' '}
              </Text>
            </Placeholder>
          )}
        </View>
      ))}
    </View>
  );
}

/** Those of `WordChange`, so that nobody sees the one take over from the other. */
const LEADING = 1.15;
const TIGHT = -0.045;

const styles = StyleSheet.create({ text: { fontWeight: '700' } });
