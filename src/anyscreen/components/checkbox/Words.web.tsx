import { useCallback, useLayoutEffect, useRef } from 'react';
import { type HostInstance, Text } from 'react-native';

import type { WordsProps } from './Words';

/** See `Words.tsx`. A browser has no `onTextLayout`, but it knows the box of every line. */
export function Words({ children, style, onLines }: WordsProps) {
  const ref = useRef<HostInstance>(null);
  const measure = useCallback(() => {
    const node = ref.current as unknown as HTMLElement | null;
    if (!node) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    const home = node.getBoundingClientRect();
    onLines(
      [...range.getClientRects()].map((r) => ({ x: r.left - home.left, y: r.top - home.top, width: r.width, height: r.height })),
    );
  }, [onLines]);
  useLayoutEffect(measure, [measure, children]);
  return (
    <Text ref={ref} style={style} onLayout={measure}>
      {children}
    </Text>
  );
}
