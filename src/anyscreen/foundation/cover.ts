import { Platform, type ViewStyle } from 'react-native';

/** For the dark layer that lies over a page and fades. In a browser it gets a layer of its own, because without one Chrome
 *  can paint it twice where a shadow lies on it. */
export const cover: ViewStyle = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: 0,
  bottom: 0,
  ...(Platform.OS === 'web' ? ({ willChange: 'opacity' } as object) : null),
};
