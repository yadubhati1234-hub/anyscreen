import { type AccessibilityActionEvent, type AccessibilityValue, Platform, type ViewProps } from 'react-native';

type Act = (event: AccessibilityActionEvent) => void;

/**
 * What something is set to, for VoiceOver, TalkBack and the screen readers of a browser. A browser never hears
 * `accessibilityValue`, and a phone knows these names too.
 */
export function heardAs(value: AccessibilityValue | undefined): ViewProps {
  if (!value) return {};
  const { min, max, now, text } = value;
  return {
    ...(min === undefined ? null : { 'aria-valuemin': min }),
    ...(max === undefined ? null : { 'aria-valuemax': max }),
    ...(now === undefined ? null : { 'aria-valuenow': now }),
    ...(text === undefined ? null : { 'aria-valuetext': text }),
  };
}

const KEYS: Record<string, string> = { ArrowRight: 'increment', ArrowUp: 'increment', ArrowLeft: 'decrement', ArrowDown: 'decrement' };

/**
 * Lets a screen reader move something one step at a time. On a phone that is an accessibility action. A browser has none, so
 * there it can be reached with Tab and listens to the arrow keys, and to Enter where `activates` says that it does something.
 */
export function steppedBy(act: Act | undefined, activates = false): ViewProps {
  if (!act) return {};
  if (Platform.OS !== 'web') return { onAccessibilityAction: act };
  const onKeyDown = (e: KeyboardEvent) => {
    const actionName = KEYS[e.key] ?? (activates && (e.key === 'Enter' || e.key === ' ') ? 'activate' : undefined);
    // With Ctrl or Command a key belongs to the browser, and one that was pressed on something inside belongs to that.
    if (!actionName || e.ctrlKey || e.metaKey || e.altKey || e.target !== e.currentTarget) return;
    e.preventDefault();
    e.stopPropagation();
    act({ nativeEvent: { actionName } } as AccessibilityActionEvent);
  };
  return { tabIndex: 0, onKeyDown } as unknown as ViewProps;
}
