import { type Ref, useState } from 'react';
import { type HostInstance, View } from 'react-native';

import { ActionSheet } from '../../components/action-sheet';
import { SettingsList } from '../../components/settings-list';
import { Switch } from '../../components/switch';
import type { Preferences } from './types';

const SCHEMES = { automatic: 'Like the phone', light: 'Light', dark: 'Dark' } as const;
const ICONS = { automatic: 'sunset', light: 'sun', dark: 'moon' } as const;
const ALL = ['automatic', 'light', 'dark'] as const;

type SettingsProps = {
  email: string;
  preferences: Preferences;
  onChange: (change: Partial<Preferences>) => void;
  onSignOut: () => void;
  /** The row to sign out, so that the question can grow out of it. */
  outRef: Ref<HostInstance>;
};

/** The few settings people look for on their own page. More than this belongs on a page of its own. */
export function Settings({ email, preferences, onChange, onSignOut, outRef }: SettingsProps) {
  const [choosing, setChoosing] = useState(false);
  const { notifications, hidden, appearance } = preferences;
  return (
    <>
      <SettingsList>
        <SettingsList.Group title="Settings">
          <SettingsList.Row icon="bell" label="Notifications" trailing={<Switch label="Notifications" value={notifications} onChange={(on) => onChange({ notifications: on })} />} />
          <SettingsList.Row icon="lock" label="Private profile" detail="Only for people you follow" trailing={<Switch label="Private profile" value={hidden} onChange={(on) => onChange({ hidden: on })} />} />
          <SettingsList.Row icon={ICONS[appearance]} label="Appearance" value={SCHEMES[appearance]} onPress={() => setChoosing(true)} />
        </SettingsList.Group>
        <SettingsList.Group>
          <SettingsList.Row icon="mail" label="Signed in as" detail={email} />
          <View ref={outRef} collapsable={false}>
            <SettingsList.Row label="Sign out" icon="arrow-right" tone="bad" chevron={false} onPress={onSignOut} />
          </View>
        </SettingsList.Group>
      </SettingsList>
      <ActionSheet
        open={choosing}
        onClose={() => setChoosing(false)}
        title="Appearance"
        actions={ALL.map((key) => ({ label: SCHEMES[key], note: key === appearance ? 'Now' : undefined, icon: ICONS[key], onPress: () => onChange({ appearance: key }) }))}
      />
    </>
  );
}
