import { type StyleProp, Text, type TextStyle } from 'react-native';

export type Line = { x: number; y: number; width: number; height: number };

export type WordsProps = {
  children: string;
  style?: StyleProp<TextStyle>;
  /** Where each line ended up. */
  onLines: (lines: Line[]) => void;
};

/** Text that says where its lines are. */
export function Words({ children, style, onLines }: WordsProps) {
  return (
    <Text
      style={style}
      onTextLayout={(e) => onLines(e.nativeEvent.lines.map(({ x, y, width, height }) => ({ x, y, width, height })))}
    >
      {children}
    </Text>
  );
}
