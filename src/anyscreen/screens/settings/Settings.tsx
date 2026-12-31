import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { DialogBackground } from '../../components/dialog';
import { HeaderScreen } from '../../components/header';
import { SearchBar } from '../../components/search-bar';
import { ThemeScope, Room, useTheme } from '../../foundation';
import { Back } from './Back';
import { List } from './List';
import { PageBar } from './PageBar';
import { AccountPage } from './pages/AccountPage';
import { AppearancePage, type Colour } from './pages/AppearancePage';
import { DevicesPage } from './pages/DevicesPage';
import { ReadingPage } from './pages/ReadingPage';
import { type Change, type Device, PAGES, type PageKey, type Person, type Values } from './values';
import { Stack } from './Stack';
import { Turnover } from './Turnover';

export type SettingsProps = {
  person: Person;
  /** What everything is set to. Give `appearance` and `accent` to the `ThemeScope` round your app as well. */
  values: Values;
  onChange: Change;
  /** Where the account is open. The first one is this phone. */
  devices: readonly Device[];
  /** The page with the devices has been looked at. */
  onDevicesSeen: () => void;
  onSignOut: (id: string) => Promise<unknown>;
  /** Answers with nothing when everything is gone, or with what to tell the person. */
  onDelete: () => Promise<string | void>;
  /** What would be lost, in numbers: "214 notes". */
  stake: string;
  /** What the person has to know before that. */
  warning: string;
  colours: readonly Colour[];
  /** A few lines in which the settings for text can be seen. */
  sample: string;
  onBack: () => void;
};

/** Settings, two pages deep, with a search that says where each one lives. */
export function Settings({ person, values, onChange, devices, onDevicesSeen, onSignOut, onDelete, stake, warning, colours, sample, onBack }: SettingsProps) {
  const theme = useTheme();
  const [page, setPage] = useState<PageKey | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  /** What the search has just led to. */
  const [found, setFound] = useState<string | null>(null);

  const show = (next: PageKey, spot: string | null = null) => {
    Keyboard.dismiss();
    setPage(next);
    setFound(spot);
    setOpen(true);
  };
  const back = () => {
    setOpen(false);
    setFound(null);
    if (page === 'devices') onDevicesSeen();
  };

  const pages = {
    appearance: () => <AppearancePage values={values} onChange={onChange} colours={colours} found={found} />,
    reading: () => <ReadingPage values={values} onChange={onChange} sample={sample} found={found} />,
    devices: () => <DevicesPage devices={devices} onSignOut={onSignOut} />,
    account: () => <AccountPage person={person} stake={stake} warning={warning} onDelete={onDelete} found={found} />,
  };
  return (
    // White cards need a page that isn't.
    <ThemeScope theme={{ ground: theme.canvas }}>
    <Turnover>
    <Room ground={theme.canvas}>
      <DialogBackground>
        <Stack
          open={open}
          onBack={back}
          onGone={() => setPage(null)}
          over={
            page ? (
              <PageBar key={page} title={PAGES[page]} onBack={back}>
                {pages[page]()}
              </PageBar>
            ) : null
          }
        >
          <HeaderScreen
            title="Settings"
            left={<Back onPress={onBack} />}
            footer={
              <View style={styles.search}>
                <ThemeScope theme={{ well: theme.raised }}>
                  <SearchBar value={query} onChangeText={setQuery} placeholder="Find a setting" autoCorrect={false} />
                </ThemeScope>
              </View>
            }
            scroll={SCROLL}
          >
            <List
              query={query}
              values={values}
              onChange={onChange}
              devices={devices}
              person={person}
              found={found}
              onOpen={show}
              onFind={(place) => {
                if (place.page) return show(place.page, place.key);
                Keyboard.dismiss();
                setQuery('');
                setFound(place.key);
              }}
            />
          </HeaderScreen>
        </Stack>
      </DialogBackground>
    </Room>
    </Turnover>
    </ThemeScope>
  );
}

const SCROLL = { showsVerticalScrollIndicator: false, keyboardShouldPersistTaps: 'handled', keyboardDismissMode: 'on-drag' } as const;

const styles = StyleSheet.create({
  search: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
});
