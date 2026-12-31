import { useLayoutEffect, useRef } from 'react';
import { type HostInstance, StyleSheet, Text, View } from 'react-native';

import type { RulerProps } from './Ruler';

/** See `Ruler.tsx`. A browser has no `onTextLayout`, but it knows the box of every line. */
export function Ruler({ text, style, room, onSize }: RulerProps) {
  const ref = useRef<HostInstance>(null);
  useLayoutEffect(() => {
    const box = ref.current as unknown as HTMLElement | null;
    if (!box) return;
    const range = document.createRange();
    range.selectNodeContents(box);
    const lines = [...range.getClientRects()];
    const tops = new Set(lines.map((line) => Math.round(line.top)));
    onSize(text ? (lines[lines.length - 1]?.width ?? 0) : 0, Math.max(1, tops.size));
  }, [text, room, style]);
  return (
    // The outer view has no size and clips, or the page could be scrolled sideways by the width of the inner one.
    <View pointerEvents="none" aria-hidden style={styles.away}>
      <View style={{ width: room ?? 6000 }}>
        <Text ref={ref} style={style}>
          {text.endsWith('\n') || !text ? `${text}\u200b` : text.replace(/ +$/, (gap) => '\u00a0'.repeat(gap.length))}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ away: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', opacity: 0 } });
