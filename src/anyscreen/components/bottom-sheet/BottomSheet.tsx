import { type ReactNode, type Ref, useContext, useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { Overlay } from '../../foundation';
import { Sheet } from './Sheet';
import { BackgroundContext } from './SheetBackground';

export type BottomSheetHandle = {
  /** Moves the sheet to one of its stops. 0 is the lowest. */
  snapTo: (stop: number) => void;
};

/** Said by screen readers. `stop` gets the part of the screen that a stop covers, 0 to 1. */
type Words = { expand: string; collapse: string; close: string; stop: (part: number) => string };

export type BottomSheetProps = {
  open: boolean;
  /** Set `open` to false in here. Called when the sheet was thrown down, or on a tap beside it, back or escape. */
  onClose?: () => void;
  /** What the sheet holds, for screen readers: "Departures". */
  label: string;
  /** The heights it rests at. Up to 1 is a share of the screen, above that points. Left out, it fits its content. */
  stops?: readonly number[];
  initialStop?: number;
  /** `false` keeps the page behind in use, for example a map. */
  modal?: boolean;
  /** Whether a hand can close it. The same as `modal` unless you say otherwise. */
  dismissible?: boolean;
  /** Stays put while the content scrolls, and always moves the sheet. */
  header?: ReactNode;
  /** Stays at the bottom of the screen at every stop, and the content passes behind it. */
  footer?: ReactNode;
  /** Called when it has come to rest at a stop. */
  onSettle?: (stop: number) => void;
  /** Pass a shared value to know how many points of the screen are covered, on every frame. */
  height?: SharedValue<number>;
  haptics?: boolean;
  words?: Partial<Words>;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<BottomSheetHandle>;
  children: ReactNode;
};

/** A sheet that rests at several heights. Put a `SheetScrollView` in it for anything that may be longer than the sheet. */
export function BottomSheet({ modal = true, ...props }: BottomSheetProps) {
  const { open } = props;
  const background = useContext(BackgroundContext);
  // One that belongs to the page is there from the start. Every other one comes up.
  const [state, setState] = useState<'gone' | 'there' | 'up'>(open ? (modal ? 'up' : 'there') : 'gone');
  if (open && state === 'gone') setState('up');
  // On its way out it still shows what it showed last, so the page is free to clear its data straight away.
  const shown = useRef(props);
  if (open) shown.current = props;
  const [out, setOut] = useState(false);
  const [refused, setRefused] = useState(0);
  useEffect(() => {
    if (!out) return;
    setOut(false);
    if (open) setRefused((n) => n + 1);
    else setState('gone');
  }, [out]);
  if (state === 'gone') return null;
  return (
    <Overlay modal={modal && open}>
      <Sheet
        {...shown.current}
        open={open}
        modal={modal}
        still={state === 'there'}
        background={background}
        refused={refused}
        onOut={() => {
          if (open) props.onClose?.();
          setOut(true);
        }}
      />
    </Overlay>
  );
}
