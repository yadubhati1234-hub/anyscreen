import Svg, { Path } from 'react-native-svg';

export type AlertKind = 'note' | 'good' | 'warning' | 'problem';

/** Like road signs, they are told apart by their outline: round for a note, a triangle for care, eight corners for stop. */
const OUTLINE: Record<AlertKind, string> = {
  note: 'M14 1.5a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25z',
  good: 'M14 1.5a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25z',
  warning: 'M14 1.8 27.4 25.6H.6z',
  problem: 'M8.8 1.5h10.4l7.3 7.3v10.4l-7.3 7.3H8.8l-7.3-7.3V8.8z',
};
const INSIDE: Record<AlertKind, string> = {
  note: 'M14 12.5v8M14 7.2v2.7',
  good: 'M8 14.6l4.2 4.1 8-8.9',
  warning: 'M14 10.5v7M14 19.8v2.7',
  problem: 'M14 6.8v8.9M14 18.2v2.8',
};

export function Sign({ kind, size, color, on }: { kind: AlertKind; size: number; color: string; on: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Path d={OUTLINE[kind]} fill={color} />
      <Path d={INSIDE[kind]} fill="none" stroke={on} strokeWidth={2.7} />
    </Svg>
  );
}
