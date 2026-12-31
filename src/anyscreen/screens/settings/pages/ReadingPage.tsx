import { StyleSheet, Text, View } from 'react-native';

import { SettingsList } from '../../../components/settings-list';
import { Stepper } from '../../../components/stepper';
import { Switch } from '../../../components/switch';
import { useTheme } from '../../../foundation';
import { Found } from '../Found';
import type { Change, Values } from '../values';

type ReadingPageProps = { values: Values; onChange: Change; sample: string; found: string | null };

/** How a page is set, with a real one above it. */
export function ReadingPage({ values, onChange, sample, found }: ReadingPageProps) {
  const theme = useTheme();
  const { textSize, justified, awake } = values;
  return (
    <>
      <View style={styles.sample}>
        <Text
          allowFontScaling={false}
          style={[styles.text, { color: theme.ink, fontSize: textSize, lineHeight: Math.round(textSize * 1.42), textAlign: justified ? 'justify' : 'left' }]}
        >
          {sample}
        </Text>
      </View>
      <SettingsList>
        <SettingsList.Group>
          <Found key="size" on={found === 'size'}>
            <SettingsList.Row
              label="Text size"
              trailing={<Stepper label="Text size" value={textSize} min={15} max={34} size={22} onChange={(size) => onChange({ textSize: size })} />}
            />
          </Found>
          <Found key="justified" on={found === 'justified'}>
            <SettingsList.Row
              label="Straight edges"
              detail="Lines end at the same place"
              trailing={<Switch label="Straight edges" value={justified} onChange={(on) => onChange({ justified: on })} />}
            />
          </Found>
          <Found key="awake" on={found === 'awake'}>
            <SettingsList.Row
              label="Keep the screen on"
              detail="It dims after ten minutes without a touch"
              trailing={<Switch label="Keep the screen on" value={awake} onChange={(on) => onChange({ awake: on })} />}
            />
          </Found>
        </SettingsList.Group>
      </SettingsList>
    </>
  );
}

const styles = StyleSheet.create({
  // As tall whatever the size, so that the keys stay under the thumb.
  sample: { height: 330, marginHorizontal: 24, marginTop: 12, marginBottom: 22, overflow: 'hidden' },
  text: { letterSpacing: -0.2 },
});
