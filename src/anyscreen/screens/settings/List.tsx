import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/avatar';
import { Badge } from '../../components/badge';
import { rank } from '../../components/search-bar';
import { SettingsList } from '../../components/settings-list';
import { Stepper } from '../../components/stepper';
import { Switch } from '../../components/switch';
import { Icon, Press, shadows, type, useTheme } from '../../foundation';
import { Found } from './Found';
import { type Change, type Device, hour, PAGES, type PageKey, type Person, type Place, PLACES, textOf, type Values } from './values';

type ListProps = {
  query: string;
  values: Values;
  onChange: Change;
  devices: readonly Device[];
  person: Person;
  found: string | null;
  onOpen: (page: PageKey) => void;
  onFind: (place: Place) => void;
};

const SCHEMES = { light: 'Light', dark: 'Dark', automatic: 'Automatic' };

/** The first page. While something is typed it is the settings that fit, each with the page it lives on. */
export function List({ query, values, onChange, devices, person, found, onOpen, onFind }: ListProps) {
  const theme = useTheme();
  if (query.trim()) {
    const fit = rank(PLACES, query, textOf);
    return (
      <SettingsList>
        <SettingsList.Group>
          {fit.map((place) => (
            <SettingsList.Row key={place.key} label={place.label} value={place.page ? PAGES[place.page] : 'This page'} onPress={() => onFind(place)} />
          ))}
        </SettingsList.Group>
        {fit.length ? null : (
          <Text accessibilityLiveRegion="polite" style={[type.body, { color: theme.quiet }]}>
            Nothing here is called “{query.trim()}”
          </Text>
        )}
      </SettingsList>
    );
  }

  const fresh = devices.filter((d) => d.fresh).length;
  return (
    <SettingsList>
      <Press
        accessibilityLabel={`${person.name}, ${person.email}. ${PAGES.account}`}
        onPress={() => onOpen('account')}
        style={[styles.person, { backgroundColor: theme.raised, boxShadow: theme.dark ? undefined : shadows.card }]}
      >
        <Avatar name={person.name} source={person.source} size={60} />
        <View style={styles.name}>
          <Text numberOfLines={1} style={[type.heading, { color: theme.ink }]}>{person.name}</Text>
          <Text numberOfLines={1} style={[type.small, { color: theme.quiet }]}>{person.email}</Text>
        </View>
        <Icon name="chevron-right" size={16} color={theme.faint} />
      </Press>
      <SettingsList.Group>
        <SettingsList.Row icon="sun" label="Appearance" value={SCHEMES[values.appearance]} onPress={() => onOpen('appearance')} />
        <SettingsList.Row icon="eye" label={PAGES.reading} value={`${values.textSize} point`} onPress={() => onOpen('reading')} />
        <SettingsList.Row
          icon="phone"
          label={PAGES.devices}
          onPress={() => onOpen('devices')}
          chevron={false}
          trailing={
            <View style={styles.end}>
              {fresh ? <Badge count={fresh} label={`${fresh} new`} /> : null}
              <Text style={[type.body, { color: theme.quiet }]}>
                {devices.length} {devices.length === 1 ? 'device' : 'devices'}
              </Text>
              <Icon name="chevron-right" size={16} color={theme.faint} />
            </View>
          }
        />
      </SettingsList.Group>

      <SettingsList.Group title="When it may ring">
        <Found key="replies" on={found === 'replies'}>
          <SettingsList.Row
            icon="message"
            label="Messages and replies"
            trailing={<Switch label="Messages and replies" value={values.replies} onChange={(replies) => onChange({ replies })} />}
          />
        </Found>
        <Found key="quiet" on={found === 'quiet'}>
          <SettingsList.Row
            icon="moon"
            label="Quiet at night"
            detail="From 22:00"
            trailing={<Switch label="Quiet at night" value={values.quiet} onChange={(quiet) => onChange({ quiet })} />}
          />
        </Found>
        {values.quiet ? (
          <SettingsList.Row
            key="until"
            icon="clock"
            label="Until"
            trailing={<Stepper label="Quiet until" value={values.until} min={5} max={11} size={20} format={hour} onChange={(until) => onChange({ until })} />}
          />
        ) : null}
      </SettingsList.Group>
    </SettingsList>
  );
}

const styles = StyleSheet.create({
  end: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingRight: 18, borderRadius: 24, borderCurve: 'continuous' },
  name: { flex: 1, gap: 2 },
});
