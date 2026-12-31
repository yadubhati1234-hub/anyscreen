import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { gradient, isDark, shade } from '../../foundation';
import { Band } from './Band';
import type { Scale } from './scale';

type CylinderProps = Scale & { color: string; marks: string; needle: string; background?: ReactNode };

/** A satin rod with the scale engraved in it. */
export function Cylinder({ color, marks, needle, background, ...scale }: CylinderProps) {
  return <Band {...scale} round marks={marks} needle={needle} background={background === undefined ? <Satin color={color} /> : background} />;
}

/** How far the colour is lifted towards white, or lowered towards black, down the rod. One soft light, straight above. */
const CURVE = [[0, -0.2], [10, 0.02], [28, 0.12], [50, 0.02], [74, -0.12], [92, -0.3], [100, -0.38]];
/** Black has nowhere darker to go, so it shows its roundness in the light alone. */
const BLACK = [[0, 0.03], [10, 0.09], [28, 0.15], [50, 0.08], [74, 0.03], [100, 0]];

function Satin({ color }: { color: string }) {
  const body = (isDark(color) ? BLACK : CURVE).map(([at, lift]) => `${shade(color, lift)} ${at}%`).join(', ');
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, gradient(`linear-gradient(180deg, ${body})`)]} />;
}
