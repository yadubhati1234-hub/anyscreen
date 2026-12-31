import { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import { SegmentedControl } from '../../../components/segmented-control';
import { WordChange } from '../../../components/word-change';
import { type, useRoom, useTheme } from '../../../foundation';
import { Found } from '../Found';
import type { Change, Values } from '../values';
import { Swatches } from '../Swatches';
import { useTurnover } from '../Turnover';

type AppearancePageProps = { values: Values; onChange: Change; colours: readonly Colour[]; found: string | null };
/** `value` is a hex value, or null for black. */
export type Colour = { name: string; value: string | null };

const NAMES = { light: 'Light', dark: 'Dark', automatic: 'Auto' };
const SAYS = {
  light: 'Bright, also at night',
  dark: 'Dark, also by day',
  automatic: 'Goes along with the phone',
};

/** Light or dark, and the colour. The page you are looking at is the example. */
export function AppearancePage({ values, onChange, colours, found }: AppearancePageProps) {
  const theme = useTheme();
  const system = useColorScheme();
  const { width } = useRoom();
  const turnover = useTurnover();
  // The word and the thumb change at once, the page when it has been turned over.
  const [chosen, setChosen] = useState(values.appearance);

  const choose = (appearance: Values['appearance']) => {
    setChosen(appearance);
    const dark = appearance === 'automatic' ? system === 'dark' : appearance === 'dark';
    if (dark === theme.dark) onChange({ appearance });
    else turnover(() => onChange({ appearance }));
  };

  const size = Math.min(140, (width - 48) / 2.55);
  return (
    <View style={styles.page}>
      <WordChange text={NAMES[chosen]} size={size} style={{ marginLeft: -size * 0.05 }} />
      <Text style={[type.body, { color: theme.quiet }]}>{SAYS[chosen]}</Text>
      <View style={styles.scheme}>
        <Found on={found === 'scheme'}>
          <SegmentedControl
            label="Light or dark"
            options={[
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
              { key: 'automatic', label: 'Auto' },
            ]}
            value={chosen}
            onChange={choose}
          />
        </Found>
      </View>
      <Found on={found === 'accent'}>
        <Text accessibilityRole="header" style={[type.heading, styles.heading, { color: theme.ink }]}>
          Colour
        </Text>
        <Swatches colours={colours} value={values.accent} onChange={(accent) => onChange({ accent })} />
      </Found>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingTop: 16 },
  scheme: { marginTop: 28, marginBottom: 44 },
  heading: { marginBottom: 16 },
});
