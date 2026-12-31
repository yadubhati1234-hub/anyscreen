import type { TextStyle } from 'react-native';

/** Text styles, without colour. The typeface is the phone's own: San Francisco on iOS, Roboto on Android. */
export const type = {
  display: { fontSize: 64, fontWeight: '500', letterSpacing: -2 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.6 },
  heading: { fontSize: 22, fontWeight: '600', letterSpacing: -0.3 },
  body: { fontSize: 17, fontWeight: '400', letterSpacing: -0.2 },
  label: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  small: { fontSize: 15, fontWeight: '400', letterSpacing: -0.1 },
  smallLabel: { fontSize: 15, fontWeight: '600', letterSpacing: -0.1 },
  caption: { fontSize: 13, fontWeight: '500' },
} as const satisfies Record<string, TextStyle>;

/** Digits that all take the same width, so a changing number doesn't shake. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };
