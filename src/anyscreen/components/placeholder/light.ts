import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { cancelAnimation, Easing, makeMutable, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

/** The one light of the app: 0 as it is about to enter the screen from the left, 1 once it has left. */
export const light = makeMutable(0);

const waiting = new Set<object>();
let lead: ((leads: boolean) => void) | undefined;

/**
 * Keeps the light on while anything waits. Returns whether this is the one that says "Loading" for all of them.
 */
export function useLight(on: boolean, label: string) {
  const [leads, setLeads] = useState(false);
  useEffect(() => {
    if (!on) return;
    const me = {};
    waiting.add(me);
    if (waiting.size === 1) {
      light.value = 0;
      const cross = withTiming(1, { duration: CROSS, easing: Easing.inOut(Easing.sin) });
      light.value = withRepeat(withSequence(cross, withDelay(PAUSE, withTiming(0, { duration: 0 }))), -1);
      lead = setLeads;
      setLeads(true);
      AccessibilityInfo.announceForAccessibility(label);
    }
    return () => {
      waiting.delete(me);
      if (lead === setLeads) lead = undefined;
      setLeads(false);
      if (waiting.size === 0) cancelAnimation(light);
    };
  }, [on, label]);
  return leads;
}

/** Slow enough to be a cloud moving off, not a scanner. */
const CROSS = 1900;
const PAUSE = 350;
