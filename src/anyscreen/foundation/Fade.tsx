import { useId } from 'react';
import { Defs, LinearGradient, Stop } from 'react-native-svg';

type FadeProps = {
  id: string;
  /** At the top. Left out for `end`, it is the same colour that runs out. */
  color: string;
  end?: string;
  /** How strong it is at the top and at the bottom. */
  from?: number;
  to?: number;
};

/** A name for a `Fade` that no other one on the page has. */
export const useFadeId = () => `fade${useId().replace(/\W/g, '')}`;

/** A colour that runs out from top to bottom, for the area under a line. Put it into the Svg, and fill the path with `url(#id)`. */
export function Fade({ id, color, end = color, from = 0.26, to = 0.02 }: FadeProps) {
  return (
    <Defs>
      <LinearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
        <Stop offset={0} stopColor={color} stopOpacity={from} />
        <Stop offset={1} stopColor={end} stopOpacity={to} />
      </LinearGradient>
    </Defs>
  );
}
