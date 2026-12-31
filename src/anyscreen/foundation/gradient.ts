import { Platform, type ViewStyle } from 'react-native';

/** A CSS gradient as a style. Older React Native versions only know the `experimental_` name. */
export function gradient(css: string): ViewStyle {
  return Platform.OS === 'web'
    ? ({ backgroundImage: css } as ViewStyle)
    : { backgroundImage: css, experimental_backgroundImage: css };
}
