import { Platform, type ViewStyle } from 'react-native';

/** Keeps a view left to right in right-to-left languages, for numbers, rulers, charts and timelines. */
export const ltr: ViewStyle = Platform.OS === 'web' ? {} : { direction: 'ltr' };
