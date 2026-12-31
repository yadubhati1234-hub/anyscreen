import { useRef, useState } from 'react';
import { type HostInstance, type ImageSourcePropType, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Dialog, DialogBackground } from '../../components/dialog';
import { ThemeScope, Room, type, useInsets, useTheme } from '../../foundation';
import { Cover, COVER, useCover } from './Cover';
import { Edit } from './Edit';
import { Pictures } from './Pictures';
import { Portrait } from './Portrait';
import { Settings } from './Settings';
import type { Fact, Picture, Preferences, Self } from './types';

export type ProfileProps = {
  self: Self;
  email: string;
  /** The photo of the person. Without one it is their initials. */
  photo?: ImageSourcePropType;
  /** The wide photo at the top, best with something calm in its lower half. */
  cover: ImageSourcePropType;
  /** Three at most: what somebody has done here, in numbers. */
  facts: readonly Fact[];
  /** The latest things they shared, and what that row is called. */
  pictures: readonly Picture[];
  picturesTitle: string;
  preferences: Preferences;
  onPreferences: (change: Partial<Preferences>) => void;
  /** Saves what was written. Give `false` if it didn't work: the fields stay open. */
  onSave: (self: Self) => Promise<boolean | void>;
  /** Opens your photo picker. */
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onOpenPicture?: (id: string) => void;
  onSignOut: () => Promise<unknown>;
  /** Leave it out where the page is a tab of its own. */
  onBack?: () => void;
  /** Free room at the end of the page, for example `useTabBarSpace()`. */
  below?: number;
};

/** Somebody's own page: their photo, what they have done, and below it the settings they look for there. */
export function Profile(props: ProfileProps) {
  const { self, email, photo, cover, facts, pictures, picturesTitle, preferences, onPreferences, onSave, onSignOut, onBack } = props;
  const theme = useTheme();
  const insets = useInsets();
  const scroll = useCover();
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const out = useRef<HostInstance>(null);
  const page = theme.canvas;

  return (
    // White cards need a page that isn't.
    <ThemeScope theme={{ ground: page }}>
      <Room ground={page}>
      <DialogBackground>
        <Cover source={cover} title={self.name} scroll={scroll} onBack={onBack}>
          <ScrollView
            {...scroll.props}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: COVER + insets.top, paddingBottom: props.below ?? insets.bottom + 28 }}
          >
            <View style={{ backgroundColor: page }}>
              <Portrait name={self.name} photo={photo} editing={editing} onEdit={() => setEditing(true)} onPick={props.onPickPhoto} onRemove={props.onRemovePhoto} />
              {editing ? (
                <Edit
                  self={self}
                  onCancel={() => setEditing(false)}
                  onSave={async (next) => {
                    if ((await onSave(next)) === false) return false;
                    setEditing(false);
                  }}
                />
              ) : (
                <View style={styles.words}>
                  <Text accessibilityRole="header" style={[type.title, styles.name, { color: theme.ink }]}>{self.name}</Text>
                  <Text style={[type.small, { color: theme.quiet }]}>{self.place}</Text>
                  {self.about ? <Text style={[type.body, styles.about, { color: theme.ink }]}>{self.about}</Text> : null}
                </View>
              )}
              <View style={styles.facts}>
                {facts.map(({ value, label }, i) => (
                  <View key={label} accessible accessibilityLabel={`${value} ${label}`} style={[styles.fact, i ? { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: theme.line } : null]}>
                    <Text maxFontSizeMultiplier={1.3} style={[styles.number, { color: theme.ink }]}>{value}</Text>
                    <Text maxFontSizeMultiplier={1.3} style={[type.caption, { color: theme.quiet }]}>{label}</Text>
                  </View>
                ))}
              </View>
              {pictures.length ? <Pictures title={picturesTitle} pictures={pictures} onOpen={props.onOpenPicture} /> : null}
              <Settings email={email} preferences={preferences} onChange={onPreferences} onSignOut={() => setLeaving(true)} outRef={out} />
            </View>
          </ScrollView>
        </Cover>
      </DialogBackground>
      </Room>
      <Dialog
        open={leaving}
        onClose={() => setLeaving(false)}
        origin={out}
        title="Sign out?"
        body={`You can come back with ${email} at any time.`}
        actions={[{ label: 'Stay', kind: 'main' }, { label: 'Sign out', kind: 'danger', onPress: onSignOut }]}
      />
    </ThemeScope>
  );
}

const styles = StyleSheet.create({
  words: { paddingHorizontal: 22, paddingTop: 14 },
  name: { fontSize: 30, lineHeight: 36 },
  about: { marginTop: 12, lineHeight: 24 },
  facts: { flexDirection: 'row', paddingHorizontal: 22, paddingTop: 22, paddingBottom: 28 },
  fact: { flex: 1, paddingLeft: 14, marginLeft: -14, marginRight: 14 },
  number: { fontSize: 24, lineHeight: 30, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
});
