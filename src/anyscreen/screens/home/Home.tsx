import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSharedValue, withSpring } from 'react-native-reanimated';

import { TabBar, useTabBarSpace } from '../../components/tab-bar';
import { ThumbMenu, type ThumbMenuAction } from '../../components/thumb-menu';
import { alpha, gradient, Icon, Room, springs, useInsets, useRoom, useTheme } from '../../foundation';
import { Boxes } from './Boxes';
import type { Day } from './day';
import { Pages } from './Pages';
import { People } from './People';
import { Today } from './Today';

export type HomeProps = {
  /** Null while it is still loading. */
  day: Day | null;
  /** What the day is about: "Moving day". */
  title: string;
  /** Two short lines for when everything is done: "Moved", "in". */
  over: readonly [string, string];
  /** A job is done. Answer with nothing when it is saved, or with what to tell the person. Then pass the new day. */
  onFinish: (id: string) => Promise<string | void>;
  /** What the round button adds, three to six things. */
  adds: readonly ThumbMenuAction[];
  addLabel: string;
};

const TABS = [
  { key: 'today', label: 'Today', icon: (color: string) => <Icon name="home" color={color} /> },
  { key: 'boxes', label: 'Boxes', icon: (color: string) => <Icon name="archive" color={color} /> },
  { key: 'people', label: 'People', icon: (color: string) => <Icon name="person" color={color} /> },
] as const;
type Key = (typeof TABS)[number]['key'];

/** The first screen of an app: the one thing that comes next, two more places, and a button to add something. */
export function Home({ day, title, over, onFinish, adds, addLabel }: HomeProps) {
  const theme = useTheme();
  const insets = useInsets();
  const [tab, setTab] = useState<Key>('today');
  const position = useSharedValue(0);
  const go = (key: Key) => {
    position.value = withSpring(TABS.findIndex((t) => t.key === key), springs.sheet);
    setTab(key);
  };
  // On a narrow phone the bar needs every point it can get, or the open tab has no room for its word.
  const side = useRoom().width < 360 ? 12 : 24;
  const bottom = Math.max(insets.bottom, 16);
  return (
    <Room ground={theme.canvas}>
    <View style={[styles.screen, { backgroundColor: theme.canvas }]}>
      <Pages position={position} current={TABS.findIndex((t) => t.key === tab)} onChange={(page) => setTab(TABS[page].key)}>
        {[
          <Scroll key="today">
            <Today day={day} title={title} over={over} onFinish={onFinish} onBoxes={() => go('boxes')} onPeople={() => go('people')} />
          </Scroll>,
          <Scroll key="boxes">
            <Boxes day={day} />
          </Scroll>,
          <Scroll key="people">
            <People day={day} />
          </Scroll>,
        ]}
      </Pages>
      <View
        pointerEvents="none"
        style={[styles.fade, { height: bottom + 110 }, gradient(`linear-gradient(0deg, ${theme.canvas} 30%, ${alpha(theme.canvas, 0)} 100%)`)]}
      />
      <TabBar tabs={TABS} value={tab} onChange={go} position={position} style={{ paddingLeft: side, paddingRight: side + BAR + 10 }} />
      <ThumbMenu label={addLabel} actions={adds} size={BAR} style={[styles.add, { bottom, right: side }]} />
    </View>
    </Room>
  );
}

function Scroll({ children }: { children: ReactNode }) {
  const insets = useInsets();
  const space = useTabBarSpace();
  const { width } = useRoom();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ width, paddingHorizontal: 16, paddingTop: insets.top + 10, paddingBottom: space }}
    >
      {children}
    </ScrollView>
  );
}

/** The height of a `TabBar`. The round button is as tall and stands on the same line, so the two are one set. */
const BAR = 64;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  add: { position: 'absolute' },
});
