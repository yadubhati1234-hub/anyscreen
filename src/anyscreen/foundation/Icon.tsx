import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { type IconName, icons } from './icons';
import { useTheme } from './theme';

export type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  /** Line width on the 24 point grid. Go down to 1.75 above 28 points, and up to 2.5 below 18. */
  weight?: number;
};

/** Decorative. Put the meaning in the label of the button or row that holds it. */
export const Icon = memo(function Icon({ name, size = 24, color, weight = 2 }: IconProps) {
  const { ink } = useTheme();
  const { s, f, g }: { s?: string; f?: string; g?: string } = icons[name];
  const paint = color ?? ink;
  if (g) {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" pointerEvents="none">
        <Path d={g} fill={paint} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" pointerEvents="none">
      <Path d={f ?? s} fill={f ? paint : 'none'} stroke={paint} strokeWidth={weight} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
});
