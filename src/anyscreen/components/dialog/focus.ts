import { AccessibilityInfo, type HostInstance, Platform } from 'react-native';

/** Moves the screen reader, or in a browser the keyboard, to a view. */
export function focus(view: HostInstance | null | undefined) {
  if (!view) return;
  if (Platform.OS === 'web') view.focus();
  else AccessibilityInfo.sendAccessibilityEvent(view, 'focus');
}
