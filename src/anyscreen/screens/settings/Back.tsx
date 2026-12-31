import { StyleSheet } from 'react-native';

import { Icon, Press, useTheme } from '../../foundation';

/** The way back. The arrow begins where the text of the page begins, and the finger gets more room than it takes. */
export function Back({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press accessibilityLabel="Back" onPress={onPress} style={styles.target}>
      <Icon name="arrow-left" size={24} color={theme.ink} />
    </Press>
  );
}

const styles = StyleSheet.create({ target: { width: 44, height: 44, marginStart: -4, marginEnd: -10, alignItems: 'center', justifyContent: 'center' } });
