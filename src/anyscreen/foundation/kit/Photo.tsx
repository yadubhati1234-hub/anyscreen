import { useState } from 'react';
import { Image, type ImageSourcePropType, type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '..';
import { fill } from './kit';

/** A photo that fills its box. `keep` is the part to show when it is too tall: 0 for the top, 1 for the bottom, with its width over its height as `shape`. */
export function Photo({ source, label, shape, keep, style }: { source: ImageSourcePropType; label?: string; shape?: number; keep?: number; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const [wide, setWide] = useState(0);
  const kept = shape && keep !== undefined;
  return (
    <View onLayout={kept ? (e) => setWide(e.nativeEvent.layout.width) : undefined} accessible={!!label} accessibilityRole="image" accessibilityLabel={label} style={[{ overflow: 'hidden', backgroundColor: fill(theme) }, style]}>
      <Image source={source} resizeMode="cover" style={kept ? { position: 'absolute', width: wide, height: wide / shape, top: `${keep * 100}%`, transform: [{ translateY: `${-keep * 100}%` }] } : { width: '100%', height: '100%' }} />
    </View>
  );
}
