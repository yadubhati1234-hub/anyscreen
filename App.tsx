import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './src/anyscreen/components/button';
import { Checklist, type Task } from './src/anyscreen/components/checklist';
import { SegmentedControl } from './src/anyscreen/components/segmented-control';
import { Slider } from './src/anyscreen/components/slider';
import { Stepper } from './src/anyscreen/components/stepper';
import { Switch } from './src/anyscreen/components/switch';
import { AnyscreenRoot, cobalt, ThemeScope, useTheme } from './src/anyscreen/foundation';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeScope palette={cobalt}>
        <AnyscreenRoot>
          <Cabin />
        </AnyscreenRoot>
      </ThemeScope>
    </SafeAreaProvider>
  );
}

function Cabin() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState<'Friday' | 'Saturday' | 'Sunday'>('Friday');
  const [guests, setGuests] = useState(4);
  const [heat, setHeat] = useState(20);
  const [sauna, setSauna] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([
    { key: 'train', text: 'Book the train', done: true },
    { key: 'skis', text: 'Wax the skis' },
    { key: 'keys', text: 'Ask Ines about the keys' },
  ]);
  const ink = { color: theme.ink };

  return (
    <ScrollView
      style={{ backgroundColor: theme.ground }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
    >
      <StatusBar style="auto" />
      <Text style={[styles.title, ink]}>Cabin weekend</Text>
      <SegmentedControl label="Arriving on" options={['Friday', 'Saturday', 'Sunday']} value={day} onChange={setDay} />
      <View style={styles.row}>
        <Text style={[styles.word, ink]}>Guests</Text>
        <Stepper label="Guests" size={28} value={guests} onChange={setGuests} min={1} max={8} />
      </View>
      <View style={styles.row}>
        <Text style={[styles.word, ink]}>Heat the sauna</Text>
        <Switch label="Heat the sauna" value={sauna} onChange={setSauna} />
      </View>
      <Slider label="Living room" value={heat} onChange={setHeat} min={14} max={26} step={1} format={(v) => `${v}°`} />
      <Checklist title="Before we go" tasks={tasks} onChange={setTasks} />
      <Button wide label={`Arrive on ${day}`} onPress={() => new Promise((done) => setTimeout(done, 900))} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, gap: 24 },
  title: { fontSize: 32, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  word: { fontSize: 17 },
});
