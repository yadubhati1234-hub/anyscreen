import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/button';
import { SettingsList } from '../../../components/settings-list';
import { type, useTheme } from '../../../foundation';
import type { Device } from '../values';

type DevicesPageProps = {
  /** The first one is the phone in the hand. */
  devices: readonly Device[];
  onSignOut: (id: string) => Promise<unknown>;
};

/** Where this account is open, and a way to close it there. */
export function DevicesPage({ devices, onSignOut }: DevicesPageProps) {
  const theme = useTheme();
  const [here, ...others] = devices;
  return (
    <>
      <View style={styles.here}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[type.display, styles.name, { color: theme.ink }]}>
          {here.name}
        </Text>
        <Text style={[type.body, { color: theme.quiet }]}>{here.seen}</Text>
      </View>
      <SettingsList>
        <SettingsList.Group title={others.length ? 'And elsewhere' : undefined} footer={others.length ? 'If you don’t know one of them, sign it out and change your email password.' : 'Nowhere else.'}>
          {others.map((device) => (
            <SettingsList.Row
              key={device.id}
              label={device.name}
              detail={device.seen}
              trailing={<Button kind="quiet" size="small" label="Sign out" onPress={() => onSignOut(device.id)} />}
            />
          ))}
        </SettingsList.Group>
      </SettingsList>
    </>
  );
}

const styles = StyleSheet.create({
  here: { paddingHorizontal: 24, paddingTop: 16, marginBottom: 40 },
  name: { marginLeft: -3 },
});
