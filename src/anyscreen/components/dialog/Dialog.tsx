import { type ReactNode, type RefObject, useContext, useEffect, useRef, useState } from 'react';
import type { HostInstance } from 'react-native';

import { type Box, Overlay, useMeasure } from '../../foundation';
import type { ActionKind } from './arrange';
import { Card } from './Card';
import { DepthContext } from './DialogBackground';
import { focus } from './focus';

export type DialogAction = {
  label: string;
  /** The dialog closes afterwards. Return a promise and it waits for that first, or stays if it gives `false`. */
  onPress?: () => unknown;
  /** `main` is for the safe answer, `danger` for the one that can't be undone. */
  kind?: ActionKind;
};

export type DialogProps = {
  open: boolean;
  /** It wants to go: an action went through, or someone tapped beside it, pulled it down or went back. */
  onClose: () => void;
  /** The question, in one line or two. */
  title?: string;
  /** What the person has to know to answer it. */
  body?: string;
  /** Three at most. One that gets out of here without harm should be among them. */
  actions: DialogAction[];
  /** What a screen reader calls it. The title, unless you say. */
  label?: string;
  /** The control that opened it. The dialog grows out of it, and goes back into it. */
  origin?: RefObject<HostInstance | null>;
  /** It can only be answered, not put away. */
  sticky?: boolean;
  haptics?: boolean;
  /** Between the text and the actions, for example a field. */
  children?: ReactNode;
};

/** A question that has to be answered before anything else, on a card that comes out of what was pressed. */
export function Dialog({ open, onClose, origin, title, label = title ?? '', ...rest }: DialogProps) {
  const measure = useMeasure();
  const depth = useContext(DepthContext);
  const [there, setThere] = useState(false);
  const [from, setFrom] = useState<Box | null>(null);
  const source = useRef(origin);
  useEffect(() => {
    source.current = origin;
  });

  useEffect(() => {
    if (!open) return;
    const ref = source.current;
    if (!ref?.current) {
      setFrom(null);
      setThere(true);
      return;
    }
    measure(ref, (box) => {
      setFrom(box);
      setThere(true);
    });
  }, [open, measure]);

  if (!there) return null;
  return (
    <Overlay modal>
      <Card
        {...rest}
        open={open}
        title={title}
        label={label}
        from={from}
        depth={depth}
        onClose={onClose}
        onGone={() => {
          setThere(false);
          focus(origin?.current);
        }}
      />
    </Overlay>
  );
}
