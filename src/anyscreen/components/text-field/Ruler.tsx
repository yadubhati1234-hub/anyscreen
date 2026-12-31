import { StyleSheet, Text, type TextStyle, View } from 'react-native';

export type RulerProps = {
  text: string;
  style: TextStyle;
  /** Where it wraps. Without it, everything is on one line. */
  room?: number;
  /** How wide the last line has come out, and how many there are. */
  onSize: (width: number, lines: number) => void;
};

/** Sets the text where nobody sees it, to know how long it is. `Ruler.web.tsx` does the same in a browser. */
export function Ruler({ text, style, room, onSize }: RulerProps) {
  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.away, { width: room ?? WIDE }]}>
      <Text
        maxFontSizeMultiplier={1.4}
        onTextLayout={({ nativeEvent: { lines } }) => onSize(text ? (lines[lines.length - 1]?.width ?? 0) : 0, Math.max(1, lines.length))}
        style={style}
      >
        {steady(text)}
      </Text>
    </View>
  );
}

/** A space at the end of a line has no width of its own. One that can't break does. */
function steady(text: string) {
  return text.endsWith('\n') || !text ? `${text}\u200b` : text.replace(/ +$/, (gap) => '\u00a0'.repeat(gap.length));
}

/** Room for a line that never wraps. */
const WIDE = 6000;

const styles = StyleSheet.create({ away: { position: 'absolute', left: 0, top: 0, opacity: 0 } });
