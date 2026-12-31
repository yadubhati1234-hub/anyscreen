import { Platform } from 'react-native';

/**
 * In a browser with a mouse nothing scrolls by dragging, so what has to be held first on a phone can be taken at once.
 * Without one, leave hover gestures out of the detector: a disabled one resets `touch-action`, and a phone's browser then takes the finger for scrolling.
 */
export const mouse = Platform.OS === 'web' && typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
