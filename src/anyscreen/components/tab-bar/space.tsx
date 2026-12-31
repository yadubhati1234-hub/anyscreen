import { View } from 'react-native';

import { useInsets } from '../../foundation';
import { covers } from './places';

/** How much room a page needs at its end so that a `TabBar` doesn't cover its last lines, in points, with the phone's own edge in it. */
export function useTabBarSpace() {
  return covers(useInsets().bottom);
}

/** That room as a view. Put it last in a `ScrollView`. */
export function TabBarSpace() {
  return <View pointerEvents="none" style={{ height: useTabBarSpace() }} />;
}
