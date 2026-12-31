import type { ImageSourcePropType } from 'react-native';

export type Appearance = 'light' | 'dark' | 'automatic';

/** Everything that can be set. Keep it in your store, and add your own here first. */
export type Values = {
  appearance: Appearance;
  /** A hex value, or null for black. */
  accent: string | null;
  textSize: number;
  justified: boolean;
  awake: boolean;
  quiet: boolean;
  /** The hour at which it may make a sound again. */
  until: number;
  replies: boolean;
};
export type Change = (change: Partial<Values>) => void;

export type Person = { name: string; email: string; source?: ImageSourcePropType };
export type Device = { id: string; name: string; seen: string; fresh?: boolean };

export type PageKey = 'appearance' | 'reading' | 'devices' | 'account';
export type Place = {
  key: string;
  label: string;
  /** The page it is on. Without one it is on the first page. */
  page?: PageKey;
  /** What else people call it. */
  also: string;
};

export const PAGES: Record<PageKey, string> = {
  appearance: 'Appearance',
  reading: 'Text and screen',
  devices: 'Signed in on',
  account: 'Account',
};

/** Where every setting lives, for the search. */
export const PLACES: readonly Place[] = [
  { key: 'scheme', label: 'Light or dark', page: 'appearance', also: 'night mode black white theme automatic' },
  { key: 'accent', label: 'Colour', page: 'appearance', also: 'color accent theme tint blue green' },
  { key: 'size', label: 'Text size', page: 'reading', also: 'font bigger larger smaller letters' },
  { key: 'justified', label: 'Straight edges', page: 'reading', also: 'justify align margins' },
  { key: 'awake', label: 'Keep the screen on', page: 'reading', also: 'sleep lock awake battery' },
  { key: 'quiet', label: 'Quiet at night', also: 'do not disturb notifications sound mute' },
  { key: 'replies', label: 'Messages and replies', also: 'notifications comments answers' },
  { key: 'devices', label: 'Signed in on', page: 'devices', also: 'sign out log out phone tablet sessions' },
  { key: 'email', label: 'Email', page: 'account', also: 'address mail login' },
  { key: 'delete', label: 'Delete everything', page: 'account', also: 'remove close account leave data' },
];

/** What the search looks through: the name first, so that it counts most. */
export const textOf = (place: Place) => `${place.label} ${place.page ? PAGES[place.page] : ''} ${place.also}`;

export const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
