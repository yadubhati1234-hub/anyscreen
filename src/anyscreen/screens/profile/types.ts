import type { ImageSourcePropType } from 'react-native';

/** What people can change about themselves. */
export type Self = {
  name: string;
  /** Where they live, or whatever is worth one line. */
  place: string;
  about: string;
};

export type Fact = { value: string; label: string };

export type Picture = { id: string; source: ImageSourcePropType; title: string; detail: string };

export type Preferences = {
  notifications: boolean;
  /** Only people they follow back see what they do. */
  hidden: boolean;
  appearance: 'automatic' | 'light' | 'dark';
};
