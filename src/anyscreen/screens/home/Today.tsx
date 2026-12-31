import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOutUp, LinearTransition } from 'react-native-reanimated';

import { AvatarGroup } from '../../components/avatar';
import { Button } from '../../components/button';
import { Placeholder } from '../../components/placeholder';
import { Progress } from '../../components/progress';
import { Icon, Press, Roll, roomFor, shadows, springs, tabular, type, useTheme } from '../../foundation';
import { type Day, inOrder } from './day';
import { Headline } from './Headline';

type TodayProps = {
  day: Day | null;
  title: string;
  /** Two short lines for when there is nothing left to do. */
  over: readonly [string, string];
  /** Answers with nothing, or with what to tell the person. */
  onFinish: (id: string) => Promise<string | void>;
  onBoxes: () => void;
  onPeople: () => void;
};

/** What comes next, who does it, how far along things are, and the rest of the day. */
export function Today({ day, title, over, onFinish, onBoxes, onPeople }: TodayProps) {
  const theme = useTheme();
  const { now, next } = inOrder(day?.jobs ?? []);
  const [refusal, setRefusal] = useState<{ day: Day | null; text: string } | null>(null);
  const quiet = [type.body, { color: theme.quiet }];

  const finish = async (id: string) => {
    setRefusal(null);
    const text = await onFinish(id).catch(() => 'No connection. Try again.');
    if (text) setRefusal({ day, text });
    return !text;
  };
  const packed = day?.boxes.length ?? 0;
  const who = day?.helpers.filter((h) => now?.who.includes(h.name)) ?? [];
  // Any news about the day makes a refusal out of date.
  const refused = refusal?.day === day ? refusal?.text : undefined;
  const more = refused ?? now?.more ?? 'Nothing left on the list today';

  const card = [styles.card, { backgroundColor: theme.raised, boxShadow: theme.dark ? undefined : shadows.card }];
  return (
    <View>
      <View style={styles.head}>
        <Placeholder ready={!!day} last={0.45}>
          <Text style={[type.small, { color: theme.quiet }]}>{day?.date ?? ' '}</Text>
        </Placeholder>
        <Text accessibilityRole="header" style={[type.title, styles.title, { color: theme.ink }]}>{title}</Text>
      </View>
      <View style={card}>
      <View style={styles.next}>
        <View style={styles.fill}>
          <Headline lines={day && (now ? [now.what, now.at] : over)} />
        </View>
        {/* It stays from one job to the next, and only the people on it change. */}
        {now ? <AvatarGroup key={now.who.join()} people={who} max={3} size={40} onPress={onPeople} /> : null}
      </View>
      <Placeholder ready={!!day} last={0.8}>
        <Text accessibilityLiveRegion="polite" numberOfLines={1} style={[type.body, { color: refused ? theme.bad : theme.quiet }]}>
          {day ? more : ' '}
        </Text>
      </Placeholder>

      <View style={styles.act}>
        {now ? (
          // It stays the same button from one job to the next, so that its tick can finish.
          <Button wide label={now.done} onPress={() => finish(now.id)} />
        ) : null}
      </View>
      </View>

      <Press disabled={!day} accessibilityLabel={`${packed} of ${day?.total ?? 0} boxes packed`} onPress={onBoxes} style={[card, styles.boxes]}>
        {day ? (
          <View style={styles.count}>
            <Roll text={String(packed)} value={packed} size={17} weight="700" color={theme.ink} style={{ width: roomFor(String(packed), 17) }} />
            <Text style={[type.body, tabular, styles.fill, { color: theme.ink }]}> of {day.total} boxes packed</Text>
            <Icon name="chevron-right" size={16} color={theme.faint} />
          </View>
        ) : (
          <Text style={quiet}>Counting the boxes</Text>
        )}
        <Progress value={day ? packed / day.total : undefined} label="Boxes packed" />
      </Press>

      {next.length ? (
        <Text accessibilityRole="header" style={[type.heading, styles.later, { color: theme.ink }]}>
          Later today
        </Text>
      ) : null}
      <View style={next.length ? card : null}>
      {next.map((job, i) => (
        <Animated.View key={job.id} accessible layout={CLOSE_UP} exiting={FadeOutUp.duration(200)} style={[styles.row, i > 0 && styles.ruled, { borderTopColor: theme.line }]}>
          <Text style={[type.body, tabular, styles.at, { color: theme.quiet }]}>{job.at}</Text>
          <Text style={[type.label, { color: theme.ink }]}>{job.what}</Text>
          <Text numberOfLines={1} style={[type.body, styles.more, { color: theme.quiet }]}>
            {job.more}
          </Text>
        </Animated.View>
      ))}
      </View>
    </View>
  );
}

const CLOSE_UP = LinearTransition.springify().mass(1).stiffness(springs.settle.stiffness).damping(springs.settle.damping);

const styles = StyleSheet.create({
  head: { paddingHorizontal: 4, marginBottom: 16 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '700' },
  card: { borderRadius: 24, borderCurve: 'continuous', paddingHorizontal: 18 },
  next: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 16, marginBottom: 6 },
  fill: { flex: 1 },
  act: { minHeight: 18, marginTop: 16, marginBottom: 18 },
  boxes: { marginTop: 12, paddingVertical: 18, gap: 12 },
  later: { marginTop: 26, marginBottom: 12, paddingHorizontal: 4 },
  ruled: { borderTopWidth: StyleSheet.hairlineWidth },
  count: { flexDirection: 'row', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', height: 56 },
  at: { width: 62 },
  more: { flex: 1, marginLeft: 12, textAlign: 'right' },
});
