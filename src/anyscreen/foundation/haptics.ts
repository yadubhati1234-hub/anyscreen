import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { scheduleOnRN } from 'react-native-worklets';

const { AndroidHaptics: A, ImpactFeedbackStyle: I, NotificationFeedbackType: N } = Haptics;

// Android 14 (34) and 11 (30) added the finer ones. Older phones refuse a name they don't know and stay still.
const sdk = Platform.OS === 'android' ? Number(Platform.Version) : 0;
const since = <T,>(version: number, fine: T, plain: T) => (sdk >= version ? fine : plain);

const FEEL = {
  /** Passed one step. */
  tick: [() => Haptics.selectionAsync(), since(34, A.Segment_Frequent_Tick, A.Clock_Tick)],
  /** Passed a step that matters: a labelled tick, a detent, the point where letting go will act. */
  notch: [() => Haptics.impactAsync(I.Light), since(34, A.Segment_Tick, A.Clock_Tick)],
  /** Picked something up. */
  grab: [() => Haptics.impactAsync(I.Medium), since(34, A.Drag_Start, A.Long_Press)],
  /** Set something down. */
  land: [() => Haptics.impactAsync(I.Soft), since(30, A.Gesture_End, A.Virtual_Key)],
  /** Hit a hard stop. */
  stop: [() => Haptics.impactAsync(I.Rigid), A.Clock_Tick],
  /** It worked. */
  confirm: [() => Haptics.notificationAsync(N.Success), since(30, A.Confirm, A.Virtual_Key)],
  /** It didn't. */
  refuse: [() => Haptics.notificationAsync(N.Error), since(30, A.Reject, A.Long_Press)],
} as const;

export type Feel = keyof typeof FEEL;

let lastTick = 0;

/** Plays a haptic. Call it from React code. */
export function play(feel: Feel) {
  if (Platform.OS === 'web') return;
  if (feel === 'tick' || feel === 'notch') {
    // The motor can't keep up with a fast throw, so thin the steps out.
    const now = Date.now();
    if (now - lastTick < 28) return;
    lastTick = now;
  }
  const [ios, android] = FEEL[feel];
  (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : ios()).catch(() => {});
}

/** Plays a haptic from a gesture or an animated reaction. */
export function buzz(feel: Feel) {
  'worklet';
  scheduleOnRN(play, feel);
}
